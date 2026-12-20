import type { Room, Position } from '../graph/types'
import { impact, linkId } from '../graph/paths'
import { visualize } from '../scene/visual'
import type { Design } from './blueprint'
import { flowEstimate } from '../graph/load'

export const orderSteps = [
  ['Visit store', 'Frontend sends a checkout request.', 136],
  ['Prepare order', 'Collect items and compute prices.', 238],
  ['Charge card', 'Charge the calculated total.', 252],
  ['Ship order', 'Request a tracking ID after payment.', 258],
  ['Clear cart', 'Retry once if the cart cannot be cleared.', 263],
  ['Send receipt', 'A confirmation error is logged.', 280],
] as const
export function sequence(r: Room, p: Design) {
  const { mode, ids } = p
  if (mode === 'review') return r.nodes.map(n => n.id)
  if (mode === 'raft') return ['v0', 'v1', 'v2', 'v3', 'v4']
  if (mode === 'impact') return impact(r, ids).slice(0, 24)
  return ids
}
export function outcome(ids: string[], fault: string, index: number, recovery: string, order: boolean) {
  const point = ids.indexOf(fault)
  const failed = point >= 0 && point <= index
  const stop = point >= 0 && (!order || point < 4) && recovery !== 'retry'
  const last = stop ? point : ids.length - 1
  const charged = order && index >= 2 && (!stop || point > 2)
  const refund = order && point === 3 && failed && recovery === 'refund'
  const message = failed
    ? refund
      ? 'Charge reversed · hypothetical'
      : recovery === 'retry'
        ? 'Recovered on retry · hypothetical'
        : !stop
          ? point === 4
            ? 'Cart still full after retry · logged'
            : 'Email failed · logged'
          : order && point === 3
            ? 'Charged, shipping failed · review refund'
            : order && point === 2
              ? 'Charge rejected · no shipment'
              : 'Stopped at failed dependency'
    : index === last
      ? 'Completed'
      : 'Ready to advance'
  return { point, last, failed, stop, charged, refund, message, retried: recovery === 'retry' }
}
export function model(r: Room, mode: Design['mode'], ids: string[]) {
  const order = mode === 'order'
  if (mode === 'raft') {
    const nodes = ids.map((id, i) => ({
      ...r.nodes[0],
      name: 'Node ' + (i + 1),
      id,
      at: [Math.sin(i * 1.257) * 4.5, -Math.cos(i * 1.257) * 3.55] as Position,
      shape: 'stack' as const,
    }))
    const edges = nodes.flatMap((n, i) =>
      nodes.slice(i + 1).map(m => ({ from: n.id, to: m.id, path: '', proof: 'Illustrative cluster' })),
    )
    return { ...r, stage: mode, layer: undefined, nodes, edges }
  }
  const positions: Position[] = [
    [-5, 0],
    [0, 0],
    [-2.55, -3.54],
    [2.62, -3.11],
    [2.73, 3.23],
    [-2.7, 3.13],
  ]
  const nodes = ids.map((id, i) => {
    const n = r.nodes.find(n => n.id === id)!
    const at = order
      ? positions[i]
      : ids.length <= 5
        ? ([(i - (ids.length - 1) / 2) * 4.12, ids.length <= 2 ? 0 : i % 2 ? 1.11 : -1.11] as Position)
        : undefined
    return { ...n, at }
  })
  const edges = r.edges.filter(
    e => ids.includes(e.from) && ids.includes(e.to) && (!order || e.from === 'checkout' || e.to === 'checkout'),
  )
  return { ...r, nodes, edges, stage: mode }
}
export function picture(
  scene: Room,
  ids: string[],
  focus: string,
  fault: string,
  rate: number,
  weak: string,
  cluster: { leader: number; offline: number[]; log: number[] },
) {
  const failed = scene.stage === 'raft' ? cluster.offline.map(i => 'v' + i) : fault ? [fault] : []
  const visual = visualize(scene, 'explore', focus, ids, [], [], 0, 200, '')
  const voting = scene.stage === 'raft'
  if (voting) {
    visual.leader = ids[cluster.leader] ?? ''
    visual.log = cluster.log
  }
  const origin = voting ? visual.leader : focus
  visual.hot = new Set(
    scene.edges
      .filter(e => scene.stage === 'impact' || scene.stage === 'flow' || e.from === origin || e.to === origin)
      .map(linkId),
  )
  visual.focus = new Set(ids)
  visual.failed = new Set(failed)
  visual.rate = Math.min(1800, rate)
  visual.weakest = weak
  visual.color = visual.leader ? '#ffc764' : fault ? '#ffbf69' : '#64f2c4'
  return visual
}
export function pressure(
  room: Room,
  ids: string[],
  rate: number,
  copies: Record<string, number>,
  fault: string,
  buffer: number,
  cache: number,
) {
  const run = flowEstimate(room, ids, rate, { ...copies, ...(fault ? { [fault]: 0 } : {}) })
  let waiting = 0,
    time = 0,
    dropped = 0,
    handled = 0
  const stages = run.stages.map(({ node, capacity }, i) => {
    const input = i ? handled : rate
    const hits = i === 1 ? Math.floor((input * cache) / 100) : 0
    const served = Math.min(input - hits, capacity)
    const queue = Math.min(input - hits - served, buffer)
    waiting += queue
    dropped += input - hits - served - queue
    handled = served + hits
    time += capacity ? (1000 * (1 + queue / 2)) / capacity : 0
    return { node, capacity, served, queue, overloaded: input - hits > served }
  })
  // Each overloaded stage reduces the previous stage's output. The last one limits delivery.
  const weak = stages.findLast(s => s.overloaded)?.node.id ?? ''
  return { stages, handled, waiting, dropped, time: Math.round(time), weak }
}
