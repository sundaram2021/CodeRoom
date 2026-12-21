// A delayed detection may still be valid if the camera is looking at exactly
// the same scene. Compare a tiny luminance map before displaying a late mesh.
export function sceneCheck() {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 24
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let last: Uint8Array | undefined
  function sample(image: CanvasImageSource) {
    if (!ctx) return
    ctx.drawImage(image, 0, 0, 32, 24)
    const colors = ctx.getImageData(0, 0, 32, 24).data
    const signal = new Uint8Array(32 * 24)
    for (let i = 0, j = 0; i < signal.length; i++, j += 4) {
      signal[i] = (colors[j] * 3 + colors[j + 1] * 6 + colors[j + 2]) / 10
    }
    return signal
  }
  function remember(image: CanvasImageSource) {
    last = sample(image)
  }
  function matches(image: CanvasImageSource) {
    if (!last) return false
    const next = sample(image)
    if (!next) return false
    let delta = 0,
      changed = 0
    for (let i = 0; i < next.length; i++) {
      const diff = Math.abs(next[i] - last[i])
      delta += diff
      if (diff > 28) changed++
    }
    return changed < 12 && delta / next.length < 5
  }
  return { remember, matches }
}
