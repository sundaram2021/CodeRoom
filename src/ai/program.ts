import { impact, incoming, longest, route } from '../graph/paths'
import type { Room } from '../graph/types'
export const signature = {
  Tour: 2,
  Challenge: 2,
  Dive: 1,
  ImpactQuiz: 1,
  Inspect: 1,
  Connections: 1,
  TracePath: 2,
  Outage: 1,
  Compare: 2,
  Source: 1,
  LoadTest: 2,
} as const
export type Widget = keyof typeof signature
type Call = [Widget, string, string?, string[]?]
export function program(title: string, summary: string, calls: Call[]) {
  const labels = calls.map((_, i) => 'card' + i)
  const root =
    'root = Board(' + JSON.stringify(title) + ', ' + JSON.stringify(summary) + ', [' + labels.join(', ') + '])'
  return [
    root,
    ...calls.map(
      ([name, ...args], i) => labels[i] + ' = ' + name + '(' + args.map(x => JSON.stringify(x)).join(', ') + ')',
    ),
  ].join('\n')
}
// Accept a small subset of OpenUI. Only IDs in this room can be bound to controls.
export function parsePlan(text: string, ids: string[], edges: string[][]) {
  const lines = text.split('\n').map(l => l.trim())
  const root = lines.find(l => /^root\s*=\s*Board\(/.test(l))
  const match = root?.match(/^root\s*=\s*Board\((.*),\s*\[([\w,\s]+)\]\s*\)$/)
  if (!match) return ''
  try {
    const [title, summary] = JSON.parse('[' + match[1] + ']')
    if (typeof title !== 'string' || typeof summary !== 'string' || !title.trim()) return ''
    const widgets: Call[] = []
    for (const label of new Set(
      match[2]
        .split(',')
        .map(x => x.trim())
        .slice(0, 6),
    )) {
      const m = lines.find(l => l.split('=')[0].trim() === label)?.match(/^\w+\s*=\s*(\w+)\((.*)\)$/)
      if (!m || !Object.hasOwn(signature, m[1])) continue
      const kind = m[1] as Widget
      const args = JSON.parse('[' + m[2] + ']')
      const notes = kind === 'Tour' && args.length === 3 ? args.pop() : undefined
      if (args.length !== signature[kind] || !args.every((x: string) => ids.includes(x))) continue
      if (kind === 'ImpactQuiz' && !edges.some(e => e[1] === args[0])) continue
      if (['TracePath', 'LoadTest', 'Tour', 'Challenge'].includes(kind)) {
        const reachable = new Set([args[0]])
        for (const id of reachable) for (const [a, b] of edges) if (a === id) reachable.add(b)
        if (!reachable.has(args[1]) || args[0] === args[1]) continue
      }
      if (Array.isArray(notes))
        args.push(
          notes
            .filter(
              (s: unknown) =>
                typeof s === 'string' && s.length <= 240 && ids.includes(s.split('|')[0]) && s.includes('|'),
            )
            .slice(0, 24),
        )
      widgets.push([kind, ...args] as Call)
    }
    return widgets.length ? program(title.slice(0, 70), summary.slice(0, 420), widgets) : ''
  } catch {
    return ''
  }
}
export function localPlan(room: Room, q: string, selected: string) {
  const query = q.toLowerCase(),
    { nodes } = room
  function position(name: string) {
    const target = name.toLowerCase()
    const start = query.indexOf(target)
    if (start < 0) return -1
    const word = (c: string) => c && /[\w]/.test(c)
    return word(query[start - 1]) || word(query[start + target.length]) ? -1 : start
  }
  const matches = nodes
    .map(n => ({ n, index: position(n.name) }))
    .filter(o => o.index !== -1)
    .sort((a, b) => a.index - b.index || b.n.name.length - a.n.name.length)
  const busy = nodes.slice().sort((a, b) => incoming(room, b.id).length - incoming(room, a.id).length)[0]
  const first = matches[0]?.n ?? nodes.find(n => n.id === selected) ?? busy
  const id = first.id
  const other = matches[1]?.n.id
  if (/mission|quiz|challenge|teach|tour|learn|walk me/.test(query)) {
    if (/impact|fail|depend|blast/.test(query) && incoming(room, id).length)
      return program('Predict the impact', 'Pick every node that relies on ' + first.name + '.', [
        ['ImpactQuiz', id],
        ['Dive', id],
      ])
    const path = other ? route(room, id, other) : longest(room, matches.length || selected ? id : undefined)
    if (path.length > 1) {
      const a = path[0],
        b = path.at(-1)!
      return program('Explore the path', 'Follow the source references. Then try the route on your own.', [
        ['Tour', a, b],
        ['Challenge', a, b],
        ['Dive', path[1]],
      ])
    }
    return program('Explore the code', 'No longer path found. Start with the source.', [
      ['Dive', id],
      ['Connections', id],
    ])
  }
  if (/fail|down|blast|risk|break|outage|impact|unavailable/.test(query)) {
    return program(
      first.name + ' outage',
      impact(room, [id]).length - 1 + ' upstream components can reach this dependency.',
      [
        ['Outage', id],
        ['Connections', id],
        ['Source', id],
      ],
    )
  }
  if (/compare|versus|\bvs\b/.test(query) && other)
    return program('Compare components', 'Direct links in this snapshot.', [
      ['Compare', id, other],
      ['Inspect', id],
      ['Inspect', other],
    ])
  if (/load|stress|traffic|scale|trace|path|flow|request|reach|route|journey/.test(query)) {
    const best = longest(room)
    const a = other ? id : matches.length ? nodes[0].id : best[0]
    const b = other ?? (matches.length ? id : best.at(-1)!)
    const path = route(room, a, b)
    if (path.length > 1)
      return program('Request trace', 'Follow ' + (path.length - 1) + ' hops backed by source references.', [
        ['TracePath', a, b],
        ['LoadTest', a, b],
        ['Inspect', b],
        ['Source', b],
      ])
    return program('No directed path', 'No route found between those endpoints. Review the direct neighbors.', [
      ['Connections', a],
      ['Connections', b],
    ])
  }
  if (matches.length || selected)
    return program(first.name, first.description, [
      ['Dive', id],
      ['Connections', id],
      ['Source', id],
      ['Outage', id],
    ])
  const path = longest(room)
  return program(
    'Architecture overview',
    room.nodes.length +
      ' components and ' +
      room.edges.length +
      ' connections. ' +
      busy.name +
      ' has ' +
      incoming(room, id).length +
      ' direct callers.',
    [
      ['Connections', id],
      ...(path.length > 1 ? [['TracePath', path[0], path.at(-1)!] as Call] : []),
      ['Outage', id],
    ],
  )
}
