import { firstChange } from '../lib/review-context'
import type { Room } from '../graph/types'
import { readSource } from '../lib/source'
import { orderSteps, sequence } from './execution'
import type { Design } from './blueprint'

export function revision(room: Room, rev: number) {
  const target = room.review && (rev ? room.review.after : room.review.before)
  return target?.nodes.length ? target : room
}
export function spot(room: Room, p: Design, index: number, rev: number, topic = 'elect') {
  const r = revision(room, rev)
  const ids = sequence(r, p)
  const id = ids[index] ?? ids[0]
  const node = r.nodes.find(n => n.id === id) ?? r.nodes[0]
  if (p.mode === 'order')
    return {
      path: r.nodes.find(n => n.id === (index ? 'checkout' : 'web'))!.file,
      line: orderSteps[index]?.[2] ?? 136,
    }
  if (p.mode === 'raft') {
    const f = r.nodes.find(n => n.id === p.ids[0])!
    const path = f.files.find(p => /\/?raft\.go$/.test(p)) ?? f.file
    const text = r.texts?.get(path)
    const seek =
      topic === 'append'
        ? /\.Apply\(/
        : topic === 'toggle' || topic === 'heal'
          ? /VerifyLeader\(|\.Barrier\(/
          : /\.NewRaft\(|func .*Election/
    const line = (text ?? '').split('\n').findIndex(s => seek.test(s)) + 1
    return { path, line: line || 1 }
  }
  if (p.mode === 'review') {
    const change = room.review!.files.find(f => f.filename === node.file || f.previous_filename === node.file)
    return { path: node.file, line: firstChange(change?.patch, !!rev) }
  }
  const e =
    p.mode === 'impact'
      ? r.edges.find(e => e.from === id && ids.includes(e.to) && ids.indexOf(e.to) < index)
      : r.edges.find(e => e.from === ids[Math.max(0, index - 1)] && e.to === ids[Math.max(1, index)])
  return { path: e?.path ?? node.file, line: e?.line ?? node.line ?? 1 }
}
export function sourceTools(room: Room, p: Design, signal: AbortSignal) {
  return {
    read_step: async (args: Record<string, unknown>) => {
      const index = Number(args.step) || 0,
        rev = Number(args.revision) || 0
      const { path, line } = spot(room, p, index, rev, String(args.topic))
      const label = path.split('/').at(-1) + ':' + line
      try {
        const body = await readSource(revision(room, rev), path, signal)
        const lines = body.split('\n')
        if (!lines[line - 1] && line > lines.length) throw Error()
        const snippet = lines
          .slice(line - 1, line + 2)
          .map(s => s.trim().slice(0, 160))
          .join('\n')
        return { snippet, label }
      } catch {
        return { snippet: 'Preview unavailable. Open source to retry.', label }
      }
    },
  }
}
