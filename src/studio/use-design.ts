import { guidedPlan } from '../guide/questions'
import { restore, savedQuestion } from './bookmark'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Game } from '../hooks/use-playground'
import { outline } from '../graph/outline'
import { parsePlan } from '../ai/program'
import { suggest, supports, type Design } from './blueprint'
import { compose } from './composer'

function reviewRole(files: import('../lib/review').Change[], path: string) {
  const change = files.find(f => f.filename === path || f.previous_filename === path)
  return change
    ? 'PR: ' + change.status + ' +' + change.additions + ' -' + change.deletions
    : 'Nearby context only'
}
type ResponsePlan = { design?: Design; board?: string }
const cache = new WeakMap<Game['room'], Map<string, ResponsePlan>>()
export function useDesign(g: Game, previous?: Design) {
  const { room, selected, question } = g
  const [attempt, retry] = useState(0)
  const locked = useRef(false)
  const savedDesign = useMemo(
    () => (question === savedQuestion ? restore(room, g.layers.params) : undefined),
    [question, room],
  )
  const base = useMemo(
    () =>
      savedDesign ??
      (g.idea && guidedPlan(room, g.idea)) ??
      suggest(room, question, selected, g.suggested, previous),
    [room, question, selected, g.idea],
  )
  const [data, set] = useState<ResponsePlan>({ design: base })
  const [state, status] = useState('Asking Nebius…')
  const [reason, explain] = useState('')
  const [pending, offer] = useState<ResponsePlan>()
  useEffect(() => {
    if (savedDesign) {
      status('Shared · OpenUI')
      return
    }
    const op = new AbortController(),
      saved = cache.get(room) ?? new Map()
    const key = JSON.stringify([
      selected,
      question,
      g.idea?.mode,
      g.idea?.from,
      g.idea?.to,
      previous?.title,
      previous?.ids,
      previous?.fault,
      previous?.rate,
    ])
    locked.current = false
    offer(undefined)
    explain('')
    const finish = (next: ResponsePlan) => {
      if (op.signal.aborted) return
      if (locked.current) offer(next)
      else set(next)
      status('Nebius · OpenUI')
    }
    const existing = saved.get(key)
    if (existing) {
      finish(existing)
      return
    }
    status('Local preview · Asking Nebius…')
    const { order, raft } = supports(room)
    async function run() {
      try {
        if (room.local || location.protocol === 'file:')
          throw Error(room.local ? 'Private folder mode.' : 'Offline mode.')
        const nodes = room.nodes.map(({ id, name, language, kind, file, description, files, line }) => ({
          id,
          name: name.slice(0, 80),
          language: language.slice(0, 32),
          kind,
          file: file.slice(0, 160),
          declarations: line
            ? []
            : outline(room.texts?.get(file) ?? '', file)
                .slice(0, 5)
                .map(s => s.name.slice(0, 32)),
          count: files.length,
          role: g.sample ? description : room.review ? reviewRole(room.review.files, file) : undefined,
          line,
        }))
        const edges = room.edges.map(e => [e.from, e.to])
        const body = {
          question,
          selected: g.idea?.from || selected,
          nodes,
          edges,
          layer: room.layer ?? 'components',
          itinerary: base.ids.length > 1 ? base.ids : undefined,
          studio: {
            mode: base.mode,
            guided: !!g.idea,
            order,
            raft: !!raft,
            review: room.review?.number,
            previous:
              previous &&
              [previous.title, previous.mode, previous.ids.join('→'), previous.fault, previous.rate]
                .join(' ')
                .slice(0, 240),
          },
        }
        const r = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.any([op.signal, AbortSignal.timeout(56000)]),
        })
        if (!r.ok || !r.body || !r.headers.get('content-type')?.includes('text/plain'))
          throw Error(r.status === 429 ? 'Rate limit reached. Retry in a minute.' : 'Nebius unavailable.')
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
        let text = '',
          last = ''
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          text += value
          if (text.length > 32000) {
            await reader.cancel()
            throw Error('Answer too large.')
          }
          if (!value.includes('\n')) continue
          const plan = compose(
            text.slice(0, text.lastIndexOf('\n')),
            room,
            question,
            true,
            g.idea ? base : undefined,
          )
          if (plan && last !== JSON.stringify(plan) && !locked.current) {
            last = JSON.stringify(plan)
            status('Nebius · streaming')
            set({ design: plan })
          }
        }
        if (text.includes('\n!interrupted')) throw Error('Response interrupted.')
        const design = compose(text, room, question, false, g.idea ? base : undefined)
        const board = design
          ? undefined
          : parsePlan(
              text,
              nodes.map(n => n.id),
              edges,
            )
        if (!design && !board) throw Error('No usable response.')
        const result = { design, board }
        if (saved.size >= 12) saved.delete(saved.keys().next().value!)
        saved.set(key, result)
        cache.set(room, saved)
        finish(result)
      } catch (e) {
        if (op.signal.aborted) return
        const guide = import.meta.env.ROOM_GUIDE
        if (
          guide &&
          room.sha === guide.sha &&
          (question === guide.question || (g.idea?.mode === 'order' && !base.fault)) &&
          g.sample
        ) {
          if (guide.design) {
            set({ design: guide.design })
            status('Nebius · saved example')
            return
          }
        }
        if (!locked.current) set({ design: base })
        explain(e instanceof Error ? e.message : 'Unavailable.')
        status('Local graph · OpenUI')
      }
    }
    void run()
    return () => op.abort()
  }, [room, question, selected, attempt, g.idea])
  return {
    data,
    reason,
    state,
    locked,
    pending,
    retry: () => retry(n => n + 1),
    apply: () => {
      if (pending) set(pending)
      offer(undefined)
    },
  }
}
