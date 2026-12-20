import type { Room, Position } from './types'
export function layout(room: Room, portrait = false): Record<string, Position> {
  const n = room.nodes.length
  const cols = !portrait && n === 3 ? 3 : Math.max(1, Math.ceil(Math.sqrt(n * (portrait ? 0.52 : 0.84))))
  const rows = Math.ceil(n / cols)
  const ranked = [...room.nodes].sort((a, b) => degree(b.id) - degree(a.id))
  function degree(id: string) {
    return room.edges.filter(e => e.from === id || e.to === id).length
  }
  const spots = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols),
      count = Math.min(cols, n - row * cols)
    return [
      4.38 * ((i % cols) - (count - 1) / 2) + (row % 2 ? 1 : -1) * 0.86,
      (row - (rows - 1) / 2) * (room.layer ? 2.94 : 3.27),
    ] as Position
  }).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  if (portrait) {
    const order = [
      'recommend',
      'catalog',
      'redis',
      'ads',
      'web',
      'cart',
      'assistant',
      'checkout',
      'shipping',
      'currency',
      'email',
      'payment',
    ]
    const ordered = room.nodes.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    return Object.fromEntries(
      ordered.map(({ id }, i) => {
        const row = Math.floor(i / cols),
          count = Math.min(cols, n - row * cols)
        return [
          id,
          [((i % cols) - (count - 1) / 2) * 4.12 + (row % 2 ? 1 : -1) * 0.21, (row - (rows - 1) / 2) * 3.93],
        ]
      }),
    )
  }
  return Object.fromEntries(ranked.map((part, i) => [part.id, part.at ?? spots[i]]))
}
export function bounds(positions: Record<string, Position>) {
  const entries = Object.values(positions),
    xs = entries.map(p => p[0]),
    ys = entries.map(p => p[1])
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys)
  return {
    width: right - left + 4.4,
    height: bottom - top + 3.91,
    x: (right + left) / 2,
    y: (top + bottom) / 2 - 0.48,
  }
}
