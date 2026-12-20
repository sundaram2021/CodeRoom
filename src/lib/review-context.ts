import { usable } from '../graph/files'
import type { Change } from './review'
import type { Room } from '../graph/types'
import { outline } from '../graph/outline'
type Entry = { path: string; type: string; size: number }

export function relatedPaths(files: Change[], tree: Entry[]) {
  const changed = new Set(files.flatMap(f => [f.previous_filename, f.filename]))
  const dirs = new Set(files.map(f => f.filename.slice(0, f.filename.lastIndexOf('/') + 1)))
  const stems = new Set(files.flatMap(f => f.filename.split('/').slice(0, -1)))
  const candidates = tree.filter(
    t => t.type === 'blob' && t.size < 150000 && usable(t.path) && !changed.has(t.path),
  )
  function score(f: string) {
    const parts = f.split('/')
    const same = dirs.has(f.slice(0, f.lastIndexOf('/') + 1))
    const entry = /(?:^|\/)(?:main|startup|app|server|index|program|routes|[^/]+_server)\.[^.]+$/i.test(f)
    const shared = parts.filter(v => stems.has(v)).length
    return (
      (same ? 40 : 0) +
      (entry ? 15 : 0) +
      shared * 4 -
      (/\.sh$|^scripts\/|^examples\//.test(f) ? 50 : 0) -
      parts.length
    )
  }
  return candidates
    .map(t => ({ path: t.path, score: score(t.path) }))
    .sort((a, b) => b.score - a.score)
    .map(t => t.path)
}
export function labelFiles(room: Room, changed: string[]) {
  const counts = new Map<string, number>()
  for (const n of room.nodes) counts.set(n.name, 1 + (counts.get(n.name) ?? 0))
  for (const node of room.nodes) {
    const name = node.file.split('/').slice(-2).join('/')
    if (counts.get(node.name)! > 1) node.name = name
    node.count = outline(room.texts?.get(node.file) ?? '', node.file).length
    if (changed.includes(node.file)) node.name = 'Δ ' + node.name
  }
}
export function firstChange(patch: string | undefined, head: boolean) {
  if (!patch) return 1
  const lines = patch.split('\n')
  const match = lines[0].match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/)
  if (!match) return 1
  let n = Number(match[head ? 2 : 1])
  for (const line of lines.slice(1)) {
    if (line.startsWith('+') || line.startsWith('-')) return Math.max(1, n)
    if (line.startsWith(' ')) n++
  }
  return Math.max(1, n)
}
