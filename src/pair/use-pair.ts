import { useRef, useState, useEffect } from 'react'
import type { Game } from '../hooks/use-playground'
import { route } from '../graph/paths'
import { viewSchema } from './view-schema'

function snapshot(g: Game) {
  if (g.question || g.mode === 'missions') return
  if (g.mode === 'trace') return { mode: g.mode, from: g.start, to: g.end, step: g.step }
  if (g.mode === 'simulate') return { mode: g.mode, down: g.failed }
  return { mode: g.mode, node: g.selected }
}
function apply(game: Game, raw: unknown) {
  const view = viewSchema.parse(raw)
  const valid = (id: string) => game.room.nodes.some(n => n.id === id)
  if (view.mode === 'explore') {
    if (view.node && !valid(view.node)) throw Error()
    game.inspect(view.node)
  } else if (view.mode === 'trace') {
    if (!valid(view.from) || !valid(view.to)) throw Error()
    const path = route(game.room, view.from, view.to)
    if (view.step && !path[view.step]) throw Error()
    game.trace(view.from, view.to, false)
    game.seek(view.step)
  } else {
    if (!view.down.every(valid)) throw Error()
    game.simulate(view.down)
  }
  return JSON.stringify(view)
}
async function send(payload: object, signal?: AbortSignal, timeout = 12000) {
  const r = await fetch('/api/pair', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.any([AbortSignal.timeout(timeout), ...(signal ? [signal] : [])]),
  })
  if (r.status === 410) throw Error('Expired')
  if (r.status === 408 || r.status >= 500) throw Error('Temporary')
  if (!r.ok) throw Error('Unavailable')
  return r.json()
}
// A cold page can still be compiling WebGL shaders when a guest accepts the invitation.
async function connect(invite: string | undefined, game: Game, signal: AbortSignal) {
  if (!invite) return send({ view: snapshot(game) }, signal, 25000)
  try {
    return await send({ session: invite }, signal, 25000)
  } catch (e) {
    signal.throwIfAborted()
    if (!(
      e instanceof TypeError ||
      (e instanceof Error && (e.message === 'Temporary' || e.name === 'TimeoutError'))
    ))
      throw e
    await new Promise(resolve => setTimeout(resolve, 600))
    signal.throwIfAborted()
    return send({ session: invite }, signal, 25000)
  }
}
const invitation = location.hash.match(/^#pair=([a-f0-9-]{36})$/)?.[1]
const linkLayer = new URLSearchParams(location.search).get('in') || ''
export function usePair(g: Game) {
  const invite = linkLayer === g.layers.urlKey && !g.room.local && !g.room.review ? invitation : undefined
  const [open, show] = useState(!!invite)
  const [session, set] = useState('')
  const [output, code] = useState('')
  const [status, report] = useState('')
  const [busy, wait] = useState(false)
  const current = useRef(g)
  current.current = g
  const last = useRef('')
  const pending = useRef<AbortController | null>(null)
  const available = !g.room.local && !g.room.review && location.protocol !== 'file:'
  const value = JSON.stringify(snapshot(g))
  function dismiss() {
    pending.current?.abort()
    show(false)
  }
  function stop() {
    if (output && session) void send({ session, remove: true }).catch(() => {})
    set('')
    code('')
    report('')
    show(false)
  }
  async function run() {
    if (!available || !value || busy) return
    wait(true)
    report('')
    const op = new AbortController()
    pending.current = op
    try {
      const data = await connect(invite, g, op.signal)
      if (op.signal.aborted) return
      if (invite) {
        last.current = apply(g, data.view)
        show(false)
      } else {
        const url = new URL(g.share())
        url.hash = 'pair=' + data.session
        last.current = value
        code(url.href)
      }
      set(data.session)
    } catch (e) {
      if (op.signal.aborted) return
      report(
        e instanceof Error && e.message === 'Expired'
          ? 'Invitation expired. Ask for a new link.'
          : 'Connection failed. Try again.',
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => () => pending.current?.abort(), [])
  useEffect(() => {
    if (!session) return
    let failures = 0,
      timer: ReturnType<typeof setTimeout>
    const op = new AbortController()
    async function sync() {
      const view = snapshot(current.current)
      const here = JSON.stringify(view)
      if (view && !document.hidden) {
        const write = here !== last.current
        try {
          const packet = await send({ session, view: write ? view : undefined }, op.signal)
          if (op.signal.aborted) return
          failures = 0
          report('')
          if (JSON.stringify(snapshot(current.current)) === here && JSON.stringify(packet.view) !== here) {
            last.current = apply(current.current, packet.view)
          } else last.current = here
        } catch (e) {
          if (op.signal.aborted) return
          if ((e instanceof Error && e.message === 'Expired') || ++failures >= 5) {
            set('')
            code('')
            show(true)
            report('Session ended or expired. Reconnect to continue.')
            return
          }
          report('Reconnecting…')
        }
      }
      timer = setTimeout(sync, Math.min(9000, 1200 * 2 ** failures))
    }
    timer = setTimeout(sync, 100)
    return () => {
      op.abort()
      clearTimeout(timer)
    }
  }, [session])
  return {
    open,
    show,
    dismiss,
    status,
    live: !!session,
    invite,
    output,
    available,
    busy,
    run,
    stop,
    paused: !value,
  }
}
export type Pair = ReturnType<typeof usePair>
