import { LinearMipmapLinearFilter, VideoTexture } from 'three'
import type { Vector2, WebGLRenderer } from 'three'
import type { LensSettings } from './live-lens'

export function cameraTexture(video: HTMLVideoElement) {
  const texture = new VideoTexture(video)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}

export function softwareRenderer(renderer: WebGLRenderer) {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const device = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  return /swiftshader|software|llvmpipe|lavapipe|softpipe/i.test(device)
}

export function bufferSize(w: number, h: number, software: boolean) {
  const cap = software ? 1152 : 1920
  const budget = software ? 1152 * 1152 : 1920 * 1080
  const scale = Math.min(window.devicePixelRatio || 1, cap / Math.max(w, h), Math.sqrt(budget / (w * h)))
  // Keep dimensions compatible with hardware 4:2:0 video encoders.
  return [Math.max(2, 2 * Math.round(w * scale * 0.5)), Math.max(2, 2 * Math.round(h * scale * 0.5))]
}

export function crop(width: number, height: number, longest: number) {
  const ratio = longest / Math.max(width, height)
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))]
}

// requestVideoFrameCallback drives VideoTexture.version independently of
// the display. A 120 Hz screen should not shade the same 30 Hz frame four times.
export function drawGate() {
  let source: VideoTexture | undefined
  let version = -1,
    stamp = -1,
    w = 0,
    h = 0,
    lastTrust = -1
  let previous: LensSettings | undefined
  return (tex: VideoTexture, size: Vector2, settings: LensSettings, timestamp: number, trust: number) => {
    if (
      source === tex &&
      version === tex.version &&
      'requestVideoFrameCallback' in tex.image &&
      stamp === timestamp &&
      w === size.x &&
      h === size.y &&
      trust === lastTrust &&
      previous === settings
    )
      return false
    source = tex
    version = tex.version
    stamp = timestamp
    w = size.x
    h = size.y
    lastTrust = trust
    previous = settings
    return true
  }
}
