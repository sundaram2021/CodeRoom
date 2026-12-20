import type { Group, Mesh } from 'three'
import type { View } from './view'

export function projectLabels(parts: { obj: Group; label: HTMLElement; band: Mesh }[], view: View) {
  const occupied: number[][] = []
  const order = parts
    .filter(p => p.obj.visible)
    .sort(
      (a, b) =>
        Number(b.label.classList.contains('selected')) - Number(a.label.classList.contains('selected')) ||
        Number(b.band.visible) - Number(a.band.visible),
    )
  const sizes = order.map(p => p.label.offsetWidth)
  order.forEach(({ obj, label }, i) => {
    const [x, y] = view.project(obj.position)
    const width = sizes[i]
    const px = x - width / 2
    let py = y + view.scale * obj.scale.x * 1.015
    function collision(dy: number) {
      return occupied.some(([a, b, w]) => px < a + w + 3 && px + width + 3 > a && Math.abs(b - dy) < 26)
    }
    if (collision(py)) py += 26
    const hidden = collision(py)
    label.style.transform = 'translate3d(' + Math.round(px) + 'px,' + Math.round(py) + 'px,0)'
    label.style.visibility = hidden ? 'hidden' : 'visible'
    if (!hidden) occupied.push([px, py, width])
  })
}
