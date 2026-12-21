import type { Point } from './protocol'

// Compare finger separation to the user's own palm in image pixels, independent of camera distance.
function ratio(hand: Point[]) {
  const distance = (a: number, b: number) => Math.hypot(hand[a].x - hand[b].x, hand[a].y - hand[b].y)
  const palm = Math.max(distance(0, 9), distance(5, 17))
  return palm > 16 ? distance(4, 8) / palm : Infinity
}

export function pinchDetector(pinch: (x: number, y: number) => void) {
  let start = -1
  let last = -Infinity
  let closed = false
  let visible = -Infinity

  return (hand: Point[], width: number, height: number, now: number) => {
    if (hand.length < 21) {
      start = -1
      if (now - visible > 650) closed = false
      return false
    }
    visible = now
    const x = (hand[4].x + hand[8].x) / (width * 2)
    const y = (hand[4].y + hand[8].y) / (height * 2)
    const gap = ratio(hand)
    if (gap > 0.48) closed = false
    if (gap < 0.29 && x >= 0 && x <= 1 && y >= 0 && y <= 1) {
      if (start < 0) start = now
      if (!closed && now - start >= 130 && now - last >= 1000) {
        closed = true
        last = now
        pinch(x, y)
      }
    } else start = -1
    return closed
  }
}
