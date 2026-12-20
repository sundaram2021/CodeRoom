import type { Room } from './types'

export function flowEstimate(room: Room, path: string[], rate: number, copies: Record<string, number>) {
  let input = rate,
    limit = Infinity,
    weakest = ''
  const stages = path.map(id => {
    const node = room.nodes.find(n => n.id === id)!
    // Deliberately hypothetical per-replica rates. No runtime telemetry is available.
    const base = node.kind === 'client' ? 1200 : node.kind === 'data' ? 750 : node.shape === 'vault' ? 300 : 500
    const replicas = copies[id] ?? 1
    const capacity = replicas * base
    if (capacity < limit) {
      weakest = id
      limit = capacity
    }
    const received = input
    const served = Math.min(capacity, input)
    input = served
    return { node, received, served, capacity, replicas, base }
  })
  return { stages, served: input, dropped: rate - input, weakest: rate > limit ? weakest : '' }
}
export function rateFrom(value: string | null) {
  const n = Number(value)
  return Number.isInteger(n) && n >= 50 && n <= 3000 ? n : 200
}
