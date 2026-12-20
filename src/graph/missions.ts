import { impact, route, walk } from './paths'
import type { Room } from './types'
export type Mission = { type: 'route' | 'impact' | 'hunt'; a: string; b: string }
export const keyOf = (m: Mission) => [m.type, m.a, m.b].join('.')
export const nameOf = (r: Room, id: string) => r.nodes.find(n => n.id === id)?.name ?? ''
export function decodeMission(room: Room, key: string): Mission | undefined {
  const [type, a, b] = key.split('.')
  if (!room.nodes.some(n => n.id === a)) return
  if (type === 'route' && route(room, a, b).length > 1) return { type, a, b }
  if (type === 'impact' && impact(room, [a]).length > 1) return { type, a, b: '' }
  if (type === 'hunt') return { type, a, b: '' }
}
export function missions(room: Room, suggested: string[]) {
  const list: Mission[] = []
  const add = (type: Mission['type'], a: string, b = '') => list.push({ type, a, b })
  if (suggested.length > 1) {
    add('route', suggested[0], suggested.at(-1)!)
    const ranked = room.nodes
      .map(n => ({ id: n.id, risk: impact(room, [n.id]).length - 1 }))
      .filter(x => x.risk > 0)
    const candidate = ranked.sort((a, b) => Math.abs(a.risk - 3) - Math.abs(b.risk - 3))[0]
    const id = room.nodes.some(n => n.id === 'redis') ? 'redis' : candidate.id
    add('impact', id)
    const other = [...walk(room, suggested[0]).values()]
      .reverse()
      .find(p => p.length > 1 && p.at(-1) !== suggested.at(-1))
    if (other) add('route', other[0], other.at(-1)!)
  }
  if (room.nodes.length > 1)
    add(
      'hunt',
      room.nodes.find(n => n.id !== suggested[0] && n.id !== suggested.at(-1) && n.kind === 'service')?.id ??
        room.nodes[1].id,
    )
  return list
}
export function goal(room: Room, m: Mission) {
  if (m.type === 'impact') return impact(room, [m.a]).slice(1)
  if (m.type === 'hunt') return [m.a]
  return route(room, m.a, m.b).slice(1)
}
export function checkChoice(room: Room, m: Mission, found: string[], id: string) {
  const current = found.at(-1) ?? m.a
  const target = goal(room, m)
  if (found.includes(id)) return 'Already found. Pick another node.'
  if (m.type === 'hunt') return m.a === id ? '' : 'Check the filename and language, then try again.'
  if (m.type === 'impact') {
    if (m.a === id) return 'That’s the failed node. Find its callers.'
    return target.includes(id) ? '' : 'No path leads from ' + nameOf(room, id) + ' to ' + nameOf(room, m.a) + '.'
  }
  if (!room.edges.some(e => e.from === current && e.to === id))
    return nameOf(room, current) + ' has no direct link to ' + nameOf(room, id) + '.'
  const path = route(room, id, m.b)
  if (!path.length) return 'This branch does not reach ' + nameOf(room, m.b) + '.'
  return path.length === target.length - found.length
    ? ''
    : 'A shorter route exists. Follow the highlighted source clue.'
}
