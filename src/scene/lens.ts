import { Vector3 } from 'three'
import type { View } from './view'
import type { connections } from './connections'

export function makeLens(host: HTMLElement, routes: ReturnType<typeof connections>['routes'], view: View) {
  const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-route]'))
  const point = new Vector3()
  function project() {
    const taken: number[][] = []
    const rects = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-node]'))
      .filter(el => !el.classList.contains('dim') && el.style.visibility !== 'hidden' && el.offsetWidth)
      .map(el => [new DOMMatrix(el.style.transform).m41, new DOMMatrix(el.style.transform).m42, el.offsetWidth])
    routes.forEach((r, i) => {
      const btn = buttons[i]
      if (!btn) return
      btn.style.visibility = 'hidden'
      if (!r.active) return
      for (const t of [0.5, 0.39, 0.61, 0.32, 0.68]) {
        if (Math.min(t, 1 - t) * r.length < 1.4) continue
        const [x, y] = view.project(r.curve.getPoint(t, point))
        if (taken.some(([a, b]) => Math.abs(x - a) < 54 && Math.abs(y - b) < 25)) continue
        if (rects.some(([a, b, w]) => x > a - 27 && x < a + w + 27 && y > b - 13 && y < b + 40)) continue
        taken.push([x, y])
        btn.style.visibility = 'visible'
        btn.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%)'
        break
      }
    })
  }
  return { project }
}
