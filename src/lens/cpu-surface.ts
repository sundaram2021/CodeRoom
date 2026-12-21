import type { DepthFrame } from '../depth/live-depth'
import type { LensSettings } from './live-lens'
import { layer, lightField, resize } from './cpu-light'

// Estimate registration from a sparse grid. Only the small bokeh buffer is
// read. A pan or a cut should suppress old lighting without freezing the video.
function alignment(buffer: CanvasRenderingContext2D, frame: DepthFrame, age: number) {
  const { luma, width, height } = frame
  const fade = Math.max(0, Math.min(1, (6500 - age) / 2500))
  if (!luma || !fade || age < 120) return fade
  const w = buffer.canvas.width,
    h = buffer.canvas.height
  const { data } = buffer.getImageData(0, 0, w, h)
  let diff = 0
  for (let j = 0; j < 12; j++) {
    const y = (j + 0.5) / 12
    for (let i = 0; i < 16; i++) {
      const x = (i + 0.5) / 16
      const at = (Math.floor(y * h) * w + Math.floor(x * w)) * 4
      const now = (77 * data[at] + 150 * data[at + 1] + 29 * data[at + 2]) / 256
      diff += Math.abs(now - luma[Math.floor(y * height) * width + Math.floor(x * width)])
    }
  }
  return fade * Math.max(0, Math.min(1, (64 - diff / 192) / 41))
}

export function createCpuSurface(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!ctx) throw Error('Camera compositing unavailable.')
  const surface = lightField()
  const bokeh = layer()
  let key = '',
    last = -1,
    disposed = false,
    dirty = true,
    callback = 0
  function signal() {
    dirty = true
    if (!disposed) callback = video.requestVideoFrameCallback(signal)
  }
  if (typeof video.requestVideoFrameCallback === 'function') signal()
  function draw(settings: LensSettings, frame?: DepthFrame | null) {
    const vw = video.videoWidth,
      vh = video.videoHeight
    if (!ctx || disposed || !frame || !vw || !vh || video.readyState < 2) return
    const cw = canvas.clientWidth || vw,
      ch = canvas.clientHeight || vh
    const ratio = Math.min(devicePixelRatio || 1, 1152 / Math.max(cw, ch))
    const w = Math.max(2, Math.round(cw * ratio * 0.5) * 2),
      h = Math.max(2, Math.round(ch * ratio * 0.5) * 2)
    const next = JSON.stringify([frame.timestamp, w, h, vw, vh, settings])
    const age = performance.now() - frame.timestamp
    if (key === next && !dirty && Math.abs(last - video.currentTime) < 0.09 && age < 4000) return
    last = video.currentTime
    dirty = false
    resize(ctx, w, h)
    const scale = Math.max(w / vw, h / vh)
    const width = vw * scale,
      height = vh * scale
    const x = (w - width) * 0.5,
      y = (h - height) * 0.5
    if (key !== next) {
      // At 54 degrees vertical FOV, the full video spans these ray angles.
      const unit = (2 * Math.tan((27 * Math.PI) / 180)) / h
      surface.update(frame, settings, width * unit, height * unit)
      key = next
    }
    const strength = settings.focus ?? (settings.style === 'portrait' ? 0.75 : 0.1)
    const blur = strength > 0.13
    const small = Math.max(24, Math.round(blur ? 128 - 90 * strength : 32))
    const bw = Math.round((small * vw) / Math.min(vw, vh)),
      bh = Math.round((small * vh) / Math.min(vw, vh))
    resize(bokeh, bw, bh)
    bokeh.globalCompositeOperation = 'copy'
    bokeh.drawImage(video, 0, 0, bw, bh)
    const trust = alignment(bokeh, frame, age)
    // Reprojection to the original fixed camera preserves pixel identity.
    // Composite only depth-dependent shading and defocus over the latest frame.
    ctx.save()
    if (settings.mirror) ctx.setTransform(-1, 0, 0, 1, w, 0)
    ctx.drawImage(video, x, y, width, height)
    if (blur && trust) {
      bokeh.globalCompositeOperation = 'destination-in'
      bokeh.drawImage(surface.mask, 0, 0, bw, bh)
      ctx.globalAlpha = trust * Math.min(1, strength * 1.9)
      ctx.drawImage(bokeh.canvas, x, y, width, height)
    }
    ctx.globalAlpha = trust
    ctx.globalCompositeOperation = 'overlay'
    ctx.drawImage(surface.light, x, y, width, height)
    if (settings.scan && trust) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.beginPath()
      ctx.rect(settings.mirror ? 0 : w / 2, 0, w / 2, h)
      ctx.clip()
      ctx.drawImage(surface.scan, x, y, width, height)
    }
    ctx.restore()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    if (callback) video.cancelVideoFrameCallback(callback)
    for (const layer of [surface.light, surface.scan, surface.mask, bokeh.canvas]) layer.width = layer.height = 0
  }
  return { draw, dispose }
}
