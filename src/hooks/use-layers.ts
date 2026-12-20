import { useEffect, useRef, useState } from 'react'
import type { Room } from '../graph/types'
import { fileRoom, symbolRoom } from '../graph/layers'
import { readSource } from '../lib/source'
import type { Importer } from './use-import'

type Level = { room: Room; id: string }
export function useLayers(imp: Importer) {
  const [levels, set] = useState<Level[]>([{ room: imp.room, id: '' }])
  const [params, init] = useState(imp.params.has('in') ? new URLSearchParams() : imp.params)
  const [pending, wait] = useState('')
  const [error, report] = useState('')
  const active = useRef<AbortController | null>(null)
  const room = levels.at(-1)!.room
  const urlKey = levels
    .slice(1)
    .map(l => l.id)
    .join('.')
  function cancel() {
    active.current?.abort()
    report('')
    wait('')
  }
  function back(depth = levels.length - 2) {
    if (depth < 0) return
    cancel()
    init(new URLSearchParams({ node: levels[depth + 1].id }))
    set(levels.slice(0, depth + 1))
  }
  async function enter(ids: string[], restore = false) {
    cancel()
    const op = new AbortController()
    active.current = op
    const next = levels.slice()
    try {
      for (const id of ids) {
        const parent = next.at(-1)!.room
        const node = parent.nodes.find(n => n.id === id)
        if (!node || parent.layer === 'symbols') throw Error('This view is unavailable in this snapshot.')
        wait(node.name)
        const data =
          parent.layer === 'files'
            ? symbolRoom(parent, node, await readSource(parent, node.file, op.signal))
            : await fileRoom(parent, node, op.signal)
        op.signal.throwIfAborted()
        next.push({ room: data, id })
      }
      init(restore ? imp.params : new URLSearchParams())
      set(next)
    } catch (e) {
      if (!op.signal.aborted) report(e instanceof Error ? e.message : 'Could not open this layer.')
    } finally {
      if (!op.signal.aborted) wait('')
    }
  }
  useEffect(() => {
    const path = imp.params.get('in')
    if (path) void enter(path.split('.').slice(0, 2), true)
    return () => active.current?.abort()
  }, [imp.params])
  return { levels, room, params, pending, error, cancel, back, urlKey, open: (id: string) => enter([id]) }
}
export type Layers = ReturnType<typeof useLayers>
