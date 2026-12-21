import { patchSize } from './pixels'

// Raw camera orientation. A mirrored display should mirror both the video and depth map.
export type DepthFrame = {
  data: Uint8Array
  width: number
  height: number
  timestamp: number
  luma?: Uint8Array
}

type Status = (state: 'loading' | 'ready' | 'error', detail?: string) => void
type Reply = { progress?: string; loaded?: boolean; error?: string; frame?: DepthFrame }

export function startDepth(video: HTMLVideoElement, receive: (frame: DepthFrame) => void, status: Status) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  let worker: Worker | undefined
  let timer: number | undefined
  let watchdog: number | undefined
  let stopped = false
  let ready = false
  let longEdge = 210
  let last = -1
  let fast = 0

  function stop() {
    stopped = true
    worker?.terminate()
    clearTimeout(timer)
    clearTimeout(watchdog)
    canvas.width = canvas.height = 0
  }

  function fail(detail: string) {
    if (stopped) return
    stop()
    status('error', detail)
  }

  function sample() {
    if (stopped || !worker || !context) return
    const { videoWidth: w, videoHeight: h, currentTime } = video
    if (!w || !h || document.hidden || video.readyState < 2 || currentTime === last) {
      timer = window.setTimeout(sample, document.hidden ? 300 : 48)
      return
    }
    try {
      const { width, height } = patchSize(w, h, longEdge)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      const timestamp = performance.now()
      context.drawImage(video, 0, 0, width, height)
      const rgba = context.getImageData(0, 0, width, height).data
      last = currentTime
      worker.postMessage({ rgba, width, height, timestamp }, [rgba.buffer])
      watchdog = window.setTimeout(() => fail('Depth estimation timed out.'), 18000)
    } catch {
      fail('Unable to read the current camera frame.')
    }
  }

  function onReply({ data: { frame, error, loaded, progress } }: MessageEvent<Reply>) {
    if (stopped) return
    if (progress) return status('loading', progress)
    clearTimeout(watchdog)
    if (error) return fail(error)
    if (loaded) {
      status('loading', 'Estimating the first frame')
      return sample()
    }
    if (!frame) return fail('No depth estimates received.')
    if (!ready) {
      ready = true
      status('ready')
    }
    const time = performance.now() - frame.timestamp
    fast = time < 95 ? fast + 1 : 0
    if (time > 300 && longEdge > 182) longEdge -= 28
    if (fast >= 5 && longEdge < 266) {
      longEdge += 28
      fast = 0
    }
    // Never queue frames behind inference. Ignore captures taken before a device rotation.
    const size = patchSize(video.videoWidth, video.videoHeight, Math.max(frame.width, frame.height))
    if (!document.hidden && frame.width === size.width && frame.height === size.height) receive(frame)
    if (!stopped) timer = window.setTimeout(sample, Math.max(18, 100 - time, Math.min(340, time * 0.2)))
  }

  status('loading')
  try {
    if (!context) throw Error('Missing canvas')
    worker = new Worker(new URL('./depth-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = onReply
    worker.onerror = () => fail('Could not initialize the depth engine.')
    worker.onmessageerror = () => fail('Could not read depth output.')
    watchdog = window.setTimeout(() => fail('Depth model loading timed out.'), 125000)
  } catch {
    fail('This browser does not support the depth engine.')
  }
  return stop
}
