// Depth Anything V2 uses a ViT with 14×14 patches and ImageNet color normalization.
export function patchSize(width: number, height: number, longEdge: number) {
  const ratio = longEdge / Math.max(width, height)
  const align = (n: number) => Math.max(56, Math.round((n * ratio) / 14) * 14)
  return { width: align(width), height: align(height) }
}

export function pixels(rgba: Uint8ClampedArray) {
  const count = rgba.length / 4
  const rgb = new Float32Array(count * 3)
  const luma = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const r = rgba[4 * i]
    const g = rgba[4 * i + 1]
    const b = rgba[4 * i + 2]
    rgb[i] = (r / 255 - 0.485) / 0.229
    rgb[i + count] = (g / 255 - 0.456) / 0.224
    rgb[i + 2 * count] = (b / 255 - 0.406) / 0.225
    luma[i] = (r * 77 + g * 150 + b * 29 + 128) >> 8
  }
  return { rgb, luma }
}

// Model output is relative inverse depth. Clip the tails to reject isolated extreme values.
export function normalize(values: Float32Array) {
  if (!values.length || !values.every(Number.isFinite)) throw Error('Invalid depth estimates.')
  const sorted = values.slice().sort()
  const lo = sorted[Math.floor(values.length * 0.01)]
  const hi = sorted[Math.floor(values.length * 0.99)]
  const bytes = new Uint8ClampedArray(values.length)
  if (hi - lo < 1e-5) bytes.fill(128)
  else {
    const scale = 255 / (hi - lo)
    for (let i = 0; i < values.length; i++) bytes[i] = (values[i] - lo) * scale
  }
  return new Uint8Array(bytes.buffer)
}
