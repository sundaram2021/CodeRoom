import type { QuadraticBezierCurve3 } from 'three'
import type { View } from './view'
export type Rail = {
  curve: QuadraticBezierCurve3
  length: number
  reverse: boolean
  active: boolean
  moving: boolean
  color: string
  rate: number
}
export function packets(host: HTMLElement, routes: Rail[], view: View) {
  const sheet = document.createElement('canvas')
  sheet.className = 'packets'
  host.appendChild(sheet)
  const ctx = sheet.getContext('2d')!
  const dots = new Map<string, HTMLCanvasElement>()
  function sprite(color: string) {
    if (!dots.has(color)) {
      const image = document.createElement('canvas')
      image.width = image.height = 64
      const c = image.getContext('2d')!
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(0.15, '#fff7dc')
      g.addColorStop(0.21, color)
      g.addColorStop(0.46, color + '77')
      g.addColorStop(1, color + '00')
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
      dots.set(color, image)
    }
    return dots.get(color)!
  }
  function resize(w: number, h: number) {
    const d = Math.min(devicePixelRatio, 1.5)
    sheet.width = w * d
    sheet.height = h * d
    ctx.scale(d, d)
  }
  let width = 0,
    height = 0
  const pos = routes.map(() => [0, 0, 0, 0, 0, 0])
  function project() {
    width = sheet.clientWidth
    height = sheet.clientHeight
    routes.forEach(({ curve }, i) => {
      pos[i] = [...view.project(curve.v0), ...view.project(curve.v1), ...view.project(curve.v2)]
    })
  }
  function animate(time: number) {
    ctx.clearRect(0, 0, width, height)
    routes.forEach((r, i) => {
      if (!r.moving) return
      const [x, y, cx, cy, ex, ey] = pos[i]
      if (r.length > 3.5) {
        const a = Math.atan2(ey - y, ex - x) + (r.reverse ? Math.PI : 0)
        const px = 0.25 * (x + 2 * cx + ex),
          py = 0.25 * (y + 2 * cy + ey)
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(a)
        ctx.globalAlpha = r.active ? 1 : 0.75
        ctx.strokeStyle = r.active ? '#fff0ac' : '#85dad1'
        ctx.lineWidth = r.active ? 2.3 : 1.5
        ctx.beginPath()
        ctx.moveTo(-3, -3.5)
        ctx.lineTo(1, 0)
        ctx.lineTo(-3, 3.5)
        ctx.stroke()
        ctx.restore()
      }
      const count = r.active ? Math.ceil(r.rate / 250) : 1
      for (let j = 0; j < count; j++) {
        const phase = ((time * (r.active ? 3 : 1.35)) / r.length + i * 0.373 + j / count) % 1,
          t = r.reverse ? 1 - phase : phase,
          s = 1 - t
        const clearance = Math.min(t, s) * r.length
        if (clearance < 1.36) continue
        const size = Math.min(50, (r.active ? 36 : 23) * view.zoom)
        ctx.globalAlpha = Math.min(1, (clearance - 1.36) * 2)
        ctx.drawImage(
          sprite(r.active ? r.color : '#7affdb'),
          s * s * x + 2 * s * t * cx + t * t * ex - size / 2,
          s * s * y + 2 * s * t * cy + t * t * ey - size / 2,
          size,
          size,
        )
      }
    })
  }
  return { project, animate, resize, destroy: () => sheet.remove() }
}
