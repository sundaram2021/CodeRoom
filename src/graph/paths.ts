import type { Room, Link } from './types'
export const linkId = (e: Pick<Link, 'from' | 'to'>) => e.from + '>' + e.to
export const outgoing = (room: Room, id: string) => room.edges.filter(e => e.from === id)
export const incoming = (room: Room, id: string) => room.edges.filter(e => e.to === id)
export function walk(room: Room, start: string, reverse = false) {
  const paths = new Map<string, string[]>()
  if (!room.nodes.some(n => n.id === start)) return paths
  paths.set(start, [start])
  for (const [id, path] of paths) {
    for (const edge of reverse ? incoming(room, id) : outgoing(room, id)) {
      const next = reverse ? edge.from : edge.to
      if (!paths.has(next)) paths.set(next, [...path, next])
    }
  }
  return paths
}
export function route(room: Room, start: string, end: string) {
  return walk(room, start).get(end) ?? []
}
export function longest(room: Room, start?: string) {
  const ids = start ? [start] : room.nodes.map(n => n.id)
  return ids.flatMap(id => [...walk(room, id).values()]).sort((a, b) => b.length - a.length)[0] ?? []
}
export function impact(room: Room, failed: string[]) {
  const affected = new Set(failed)
  for (const id of failed) for (const next of walk(room, id, true).keys()) affected.add(next)
  return [...affected]
}
export function source(room: Room, path: string, line?: number) {
  if (room.local || !path) return undefined
  return (
    'https://github.com/' +
    room.repo +
    '/blob/' +
    room.sha +
    '/' +
    path.split('/').map(encodeURIComponent).join('/') +
    (line ? '#L' + line : '')
  )
}
