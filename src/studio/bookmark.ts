import type { Room } from '../graph/types'
import { design, modes, type Design, type Mode } from './blueprint'
export const savedQuestion = 'Replay shared workspace'
export type Bookmark = {
  mode: Mode
  ids: string[]
  index: number
  fault: string
  rate: number
  qty: number
  recovery: string
  rev: number
  copies: Record<string, number>
  buffer: number
  cache: number
}
export function link(base: string, room: Room, save?: Bookmark) {
  if (!save && !room.review) return base
  const u = new URL(base),
    q = u.searchParams
  if (room.review) {
    u.search = ''
    u.searchParams.set('repo', room.review.url)
  }
  if (!save) return u.href
  for (const [key, val] of Object.entries({
    lab: save.mode,
    a: save.ids[0],
    b: save.ids.at(-1),
    at: save.index,
    fail: save.fault,
    rps: save.rate,
    units: save.qty,
    recovery: save.recovery,
    side: save.rev,
    buffer: save.buffer,
    cache: save.cache,
  }))
    q.set(key, String(val))
  for (const [id, value] of Object.entries(save.copies)) q.set('copy.' + id, String(value))
  return u.href
}
export function restore(r: Room, q: URLSearchParams): Design | undefined {
  const mode = q.get('lab') as Mode
  if (!modes.includes(mode) || !q.has('at')) return
  const p = design(r, mode, q.get('a') ?? '', q.get('b') ?? '', '')
  const numeric = (name: string, min: number, max: number, fallback: number) => {
    const n = Number(q.get(name))
    return q.has(name) && Number.isInteger(n) && n >= min && n <= max ? n : fallback
  }
  const fault = q.get('fail') ?? ''
  if (
    p.ids.includes(fault) &&
    ['flow', 'order', 'path', 'impact'].includes(mode) &&
    (mode !== 'order' || p.ids.indexOf(fault) > 1)
  )
    p.fault = fault
  else p.fault = ''
  p.rate = numeric('rps', 1, 100000, 800)
  const recovery = q.get('recovery') ?? ''
  const options = mode === 'order' && p.fault ? ['retry', ...(p.fault === 'shipping' ? ['refund'] : [])] : []
  const stepLimit = mode === 'raft' ? 4 : mode === 'impact' ? 23 : p.ids.length - 1
  p.saved = {
    mode,
    ids: p.ids,
    fault: p.fault,
    rate: p.rate,
    index: numeric('at', 0, stepLimit, 0),
    rev: numeric('side', 0, 1, 1),
    qty: numeric('units', 1, 9, 2),
    recovery: options.includes(recovery) ? recovery : 'none',
    buffer: numeric('buffer', 0, 2000, 100),
    cache: numeric('cache', 0, 100, 0),
    copies: Object.fromEntries(p.ids.map(id => [id, numeric('copy.' + id, 1, 500, 1)])),
  }
  return p
}
