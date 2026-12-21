import type { DepthFrame } from '../depth/live-depth'
import { createLens, type LensSettings } from './live-lens'
import { createCpuSurface } from './cpu-surface'

function detect() {
  const test = document.createElement('canvas')
  const gl = test.getContext('webgl2')
  if (!gl) return false
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const name = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|software|llvmpipe|lavapipe|softpipe/i.test(name)
}
let software: boolean | undefined

// Keep one stable recording target even when the user changes the lens mid-clip.
export function createView(canvas: HTMLCanvasElement, video: HTMLVideoElement, onLost: (lost: boolean) => void) {
  software ??= detect()
  if (!software) return createLens(canvas, video, onLost)
  const cpu = createCpuSurface(canvas, video)
  const context = canvas.getContext('2d')!
  const offscreen = document.createElement('canvas')
  let gpu: ReturnType<typeof createLens> | undefined
  function draw(settings: LensSettings, frame: DepthFrame) {
    const simple = settings.style === 'natural' || settings.style === 'portrait'
    if (simple) {
      cpu.draw(settings, frame)
    } else {
      gpu ??= createLens(offscreen, video, onLost, canvas)
      if (!gpu.draw(settings, frame)) return
      if (canvas.width !== offscreen.width || canvas.height !== offscreen.height) {
        canvas.width = offscreen.width
        canvas.height = offscreen.height
      }
      context.drawImage(offscreen, 0, 0)
    }
  }
  return {
    draw,
    dispose() {
      cpu.dispose()
      gpu?.dispose()
      offscreen.width = offscreen.height = 0
    },
  }
}
