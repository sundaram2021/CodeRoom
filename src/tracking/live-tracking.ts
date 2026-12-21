import { sceneCheck } from './motion'
import { drawTracking } from './overlay'
import { pinchDetector } from './pinch'
import type { Mesh, Signal } from './protocol'

type Options = {
  mirror: boolean
  onPinch: (x: number, y: number) => void
  onStatus: (status: 'loading' | 'ready' | 'error', detail?: string) => void
}

// Queue a single downsampled frame. Detection runs in a separate worker and never blocks the renderer.
export function startTracking(video: HTMLVideoElement, canvas: HTMLCanvasElement, options: Options) {
  const ctx = canvas.getContext('2d')
  const { onStatus, mirror } = options
  const pinch = pinchDetector(options.onPinch)
  let worker: Worker | undefined
  const scene = sceneCheck()
  let delayed = false
  let mesh: Mesh | undefined
  let timer = 0,
    watchdog = 0,
    clear = 0
  let last = -1
  let closed = false

  function erase() {
    ctx?.clearRect(0, 0, canvas.width, canvas.height)
  }
  function stop() {
    closed = true
    window.clearTimeout(timer)
    window.clearTimeout(watchdog)
    window.clearTimeout(clear)
    worker?.terminate()
    erase()
  }
  function fail() {
    if (closed) return
    stop()
    onStatus('error', 'Tracking unavailable. Check your connection and try again.')
  }

  async function capture() {
    if (closed || !worker) return
    if (document.hidden || video.readyState < 2 || video.paused || video.currentTime === last) {
      timer = window.setTimeout(capture, 50)
      return
    }
    last = video.currentTime
    const time = performance.now()
    const scale = Math.min(1, (delayed ? 336 : 480) / Math.max(video.videoWidth, video.videoHeight))
    try {
      watchdog = window.setTimeout(fail, 15000)
      const bitmap = await createImageBitmap(video, {
        resizeWidth: Math.round(video.videoWidth * scale),
        resizeHeight: Math.round(video.videoHeight * scale),
        resizeQuality: 'low',
      })
      if (closed) return bitmap.close()
      if (delayed) scene.remember(bitmap)
      worker.postMessage({ bitmap, time }, [bitmap])
    } catch {
      fail()
    }
  }

  function receive({ data }: MessageEvent<Signal>) {
    if (closed || !ctx) return
    window.clearTimeout(watchdog)
    if ('error' in data) return fail()
    if ('mesh' in data) {
      mesh = data.mesh
      onStatus('ready')
      void capture()
      return
    }
    const age = performance.now() - data.frame.time
    const steady = delayed && age < 4000 && age >= 400 && !document.hidden && scene.matches(video)
    delayed = age > 250
    if (mesh && !document.hidden && (age < 400 || steady)) {
      window.clearTimeout(clear)
      drawTracking(ctx, mesh, data.frame, mirror, pinch)
      clear = window.setTimeout(erase, steady ? 850 : 400)
    }
    timer = window.setTimeout(capture, Math.max(15, 65 - age))
  }

  onStatus('loading')
  if (!ctx || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function') {
    onStatus('error', 'Face and hand tracking needs a modern browser with OffscreenCanvas.')
    return stop
  }
  try {
    worker = new Worker(new URL('./tracking-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = receive
    worker.onerror = fail
    worker.onmessageerror = fail
    watchdog = window.setTimeout(fail, 90000)
  } catch {
    fail()
  }
  return stop
}
