import { longest, route } from '../graph/paths'
import type { Room } from '../graph/types'
export const modes = ['order', 'path', 'flow', 'impact', 'lesson', 'review', 'raft'] as const
export type Mode = (typeof modes)[number]
export type Design = {
  mode: Mode
  saved?: import('./bookmark').Bookmark
  presets?: import('./bindings').Preset[]
  ids: string[]
  title: string
  summary: string
  tools: Tool[]
  fault: string
  notes: Record<string, string>
  rate: number
}
export type Tool =
  | 'Basket'
  | 'Faults'
  | 'Capacity'
  | 'Callers'
  | 'Coach'
  | 'Challenge'
  | 'Patch'
  | 'Checklist'
  | 'Cluster'
  | 'Neighbors'
  | 'Compare'
export const defaults: Record<Mode, Tool[]> = {
  order: ['Basket', 'Faults', 'Challenge'],
  path: ['Coach', 'Faults', 'Neighbors'],
  flow: ['Capacity', 'Faults', 'Compare'],
  impact: ['Faults', 'Callers', 'Challenge'],
  lesson: ['Coach', 'Challenge', 'Neighbors'],
  review: ['Patch', 'Checklist'],
  raft: ['Cluster', 'Coach', 'Challenge'],
}
const title: Record<Mode, string> = {
  order: 'Follow an order',
  path: 'Follow the request',
  flow: 'Find the bottleneck',
  impact: 'Test the blast radius',
  lesson: 'Learn this route',
  review: 'Review changes',
  raft: 'Elect a leader',
}
export function supports(room: Room) {
  const order =
    room.nodes.some(n => n.id === 'web') && room.repo === 'GoogleCloudPlatform/microservices-demo' && !room.layer
  const raft = room.nodes.find(n => n.files.some(f => /(^|\/)raft[./_-]/i.test(f)))
  return { order, raft }
}
export function design(room: Room, mode: Mode, a: string, b: string, question: string): Design {
  const { order, raft } = supports(room)
  if (room.review) mode = 'review'
  if (
    (mode === 'review' && !room.review) ||
    (mode === 'order' && !order) ||
    (mode === 'raft' && !raft) ||
    (room.layer && mode === 'flow')
  )
    mode = 'path'
  const first = room.nodes.find(n => n.id === a)?.id || room.nodes[0].id
  let ids = route(room, first, b)
  if (!ids.length) ids = longest(room, first)
  if (mode === 'order') ids = ['web', 'checkout', 'payment', 'shipping', 'cart', 'email']
  if (mode === 'impact') ids = [first]
  if (mode === 'raft') ids = [raft!.id]
  if (mode === 'review') ids = room.nodes.map(n => n.id)
  const needFault = /fail|break|down|outage|stop|unavailable|wrong|declin/i.test(question)
  const fault =
    mode === 'impact'
      ? first
      : needFault && ['path', 'flow', 'order'].includes(mode)
        ? mode === 'order'
          ? /ship/i.test(question)
            ? 'shipping'
            : /cart/i.test(question)
              ? 'cart'
              : /email/i.test(question)
                ? 'email'
                : 'payment'
          : ids.at(-1)!
        : ''
  const volume = question.replaceAll(',', '').match(/(\d+)\s*(k)?\s*(?:rps|requests|\/s)/i)
  const rate = volume ? Math.min(100000, Math.max(1, Number(volume[1]) * (volume[2] ? 1000 : 1))) : 800
  return {
    mode,
    ids,
    fault,
    rate,
    tools: defaults[mode],
    title: title[mode],
    notes: {},
    summary: {
      order: 'Step through PlaceOrder. Break a call and inspect what still runs.',
      path: room.layer
        ? 'Follow static references to the source.'
        : 'Select any stop to see the source behind each connection.',
      lesson: 'Explore the highlighted route, then reconstruct it from memory.',
      flow: 'Tune a simulated request stream. See which service limits completed requests.',
      impact: 'Toggle a dependency to find callers that could be affected.',
      raft: 'Run a five-voter simulation alongside this repository’s Raft code.',
      review: room.review?.title ?? '',
    }[mode],
  }
}
export function suggest(room: Room, q: string, selected: string, path: string[], previous?: Design) {
  const { order, raft } = supports(room)
  const low = q.toLowerCase()
  const matches = room.nodes
    .map(n => ({ id: n.id, at: low.indexOf(n.name.toLowerCase()) }))
    .filter(n => n.at >= 0)
    .sort((a, b) => a.at - b.at)
  const teach = /teach|tour|learn|quiz|mission|challenge/i.test(q)
  const mode = room.review
    ? 'review'
    : raft && /raft|consensus|elect|partition/i.test(q)
      ? 'raft'
      : /load|requests|scale|traf+ic|rps|concurrent|capacity/i.test(q)
        ? 'flow'
        : order && /place.?order|ship.*fail|fail.*ship|checkout lab|cart cleanup/i.test(q)
          ? 'order'
          : teach
            ? 'lesson'
            : /fail|break|outage|risk|down|blast/i.test(q)
              ? 'impact'
              : (previous?.mode ?? 'path')
  const a =
    (mode === 'lesson' && q.startsWith('Teach me this repo.') ? path[0] : matches[0]?.id) ||
    selected ||
    previous?.ids[0] ||
    path[0]
  const b =
    teach && q.startsWith('Teach me this repo.')
      ? path.at(-1)!
      : matches.at(1)?.id || (previous?.mode === mode ? previous.ids.at(-1) : undefined) || path.at(-1)!
  return design(room, mode, a, b, q)
}
export function opening(room: Room, params: URLSearchParams, sample: boolean) {
  if (params.has('lab') && params.has('at')) return 'Replay shared workspace'
  if (room.review) return 'Review this pull request'
  if (params.get('lab') === 'order' && sample) return 'Run the checkout lab and explain PlaceOrder'
  return ''
}
