import type { View } from './view'
export function gestures(
  el: HTMLElement,
  view: View,
  hit: (x: number, y: number) => string,
  choose: (id: string) => void,
  invalidate: () => void,
  drag: (id: string, x: number, y: number) => void,
) {
  const points = new Map<number, number[]>()
  const ctrl = new AbortController()
  const opts = { signal: ctrl.signal }
  let distance = 0,
    pan = false,
    dragging = ''
  const span = () => {
    const [a, b] = [...points.values()]
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))
  }
  el.addEventListener('contextmenu', e => e.preventDefault(), opts)
  el.addEventListener(
    'pointerdown',
    e => {
      if (points.size === 0) distance = 0
      pan = e.shiftKey || e.button !== 0
      dragging = !pan && points.size === 0 && e.pointerType === 'mouse' ? hit(e.clientX, e.clientY) : ''
      points.set(e.pointerId, [e.clientX, e.clientY])
      el.setPointerCapture(e.pointerId)
    },
    opts,
  )
  el.addEventListener(
    'pointermove',
    e => {
      const p = points.get(e.pointerId)
      if (!p) {
        el.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : 'grab'
        return
      }
      const n = points.size > 1 ? span() : 0
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1]
      distance += Math.abs(dx) + Math.abs(dy)
      points.set(e.pointerId, [e.clientX, e.clientY])
      if (n) {
        view.magnify(span() / n)
        view.pan(dx / 2, dy / 2)
        distance = 99
      } else if (pan) view.pan(dx, dy)
      else if (distance > 4 && dragging) drag(dragging, dx, dy)
      else if (distance > 4) view.orbit(dx, dy)
      el.style.cursor = 'grabbing'
      invalidate()
    },
    opts,
  )
  el.addEventListener(
    'pointerup',
    e => {
      if (distance < 5 && e.button === 0) choose(hit(e.clientX, e.clientY))
      points.delete(e.pointerId)
      el.style.cursor = 'grab'
    },
    opts,
  )
  el.addEventListener('pointercancel', e => points.delete(e.pointerId), opts)
  el.addEventListener(
    'wheel',
    e => {
      e.preventDefault()
      view.magnify(Math.exp(-Math.sign(e.deltaY) * Math.min(0.25, Math.abs(e.deltaY) * 0.002)))
      invalidate()
    },
    { ...opts, passive: false },
  )
  return () => ctrl.abort()
}
