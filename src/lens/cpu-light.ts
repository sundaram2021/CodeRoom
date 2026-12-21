import type { DepthFrame } from '../depth/live-depth'
import type { LensSettings } from './live-lens'

export function layer(alpha = true) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { alpha, willReadFrequently: true })
  if (!context) throw Error('Camera compositing unavailable.')
  return context
}

export function resize(context: CanvasRenderingContext2D, width: number, height: number) {
  const { canvas } = context
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
}

function pixels(context: CanvasRenderingContext2D, w: number, h: number) {
  resize(context, w, h)
  return context.createImageData(w, h)
}

function wire(x: number) {
  return Math.max(0, 1 - Math.abs(x - Math.round(x)) * 8)
}

export function lightField() {
  const light = layer(false),
    mask = layer(),
    scan = layer(false)
  function update(frame: DepthFrame, settings: LensSettings, spanX: number, spanY: number) {
    const { data, width: w, height: h, luma } = frame
    const portrait = settings.style === 'portrait'
    const keyX = ((settings.light ?? 0.35) - 0.5) * 2.5 * (settings.mirror ? -1 : 1)
    const inv = 1 / Math.sqrt(keyX * keyX + 0.62 * 0.62 + 0.92 * 0.92)
    const strength = settings.relief ?? 0.7
    const tint = settings.warmth ?? 0
    const exposure = Math.pow(2, (settings.exposure ?? 0) * 0.72)
    const lights = pixels(light, w, h)
    const blur = pixels(mask, w, h)
    const grid = settings.scan ? pixels(scan, w, h) : null
    const stepX = spanX / w,
      stepY = spanY / h
    // Relative inverse depth a maps a ray (u,v,-1) to (u,v,-1)/a.
    // The cross product of the two camera-space surface derivatives is
    // proportional to (-a_u,-a_v,a-u*a_u-v*a_v). Compress steep edge slopes.
    const dx = (0.66 * 0.24) / (510 * stepX),
      dy = (0.66 * 0.24) / (510 * stepY)
    for (let y = 0; y < h; y++) {
      const v = spanY * 0.5 - (y + 0.5) * stepY
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          j = i * 4
        const u = (x + 0.5) * stepX - spanX * 0.5
        const center = data[i],
          d = center / 255
        const left = data[x > 0 ? i - 1 : i],
          right = data[x + 1 < w ? i + 1 : i]
        const up = data[y > 0 ? i - w : i],
          down = data[y + 1 < h ? i + w : i]
        const nx = (left - right) * dx,
          ny = (down - up) * dy
        const nz = Math.max(0.08, 0.34 + 0.66 * d + u * nx + v * ny)
        const dot = ((keyX * nx + 0.62 * ny + 0.92 * nz) * inv) / Math.sqrt(nx * nx + ny * ny + nz * nz)
        const contact = Math.min(0.3, Math.max(0, (up + down + left + right - center * 4 - 8) * 0.0015))
        const shape = Math.max(-0.42, (dot - 0.92 * inv) * 0.66) + (d - 0.47) * 0.22 - contact
        const near = Math.min(1, Math.max(0, (d - 0.04) / (portrait ? 0.5 : 0.33)))
        const focus = near * near * (3 - 2 * near)
        const edge = x / w - 0.5,
          vertical = y / h - 0.5
        const gain = shape + (portrait ? focus * 0.11 - (edge * edge + vertical * vertical) * 0.5 : 0)
        const amount = 127.5 * exposure * (1 + gain * strength)
        lights.data[j] = amount * (1 + tint * 0.15)
        lights.data[j + 1] = amount * (1 + tint * 0.012)
        lights.data[j + 2] = amount * (1 - tint * 0.17)
        lights.data[j + 3] = 255
        blur.data[j + 3] = 255 * (1 - focus)
        if (grid) {
          const range = 1 / (0.67 + 0.66 * (d - 0.5) * strength)
          const line = Math.max(wire(u * range * 15), wire(v * range * 15))
          const shade = 0.1 + 0.15 * dot + 0.18 * d + (0.24 * (luma?.[i] ?? 0)) / 255 + line * 0.55
          grid.data[j] = 5 + (20 + 66 * d) * shade
          grid.data[j + 1] = 10 + (170 + 85 * d) * shade
          grid.data[j + 2] = 19 + (240 - 45 * d) * shade
          grid.data[j + 3] = 255
        }
      }
    }
    light.putImageData(lights, 0, 0)
    mask.putImageData(blur, 0, 0)
    if (grid) scan.putImageData(grid, 0, 0)
  }
  return { update, light: light.canvas, mask: mask.canvas, scan: scan.canvas }
}
