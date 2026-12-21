import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createCapture, type Capture } from './media'
import { recordingSupported, videoJob } from './recorder'

type Status = 'idle' | 'starting' | 'recording' | 'saving'
type Job = { stop(): void }

export function useRecorder(canvasRef: RefObject<HTMLCanvasElement | null>, live: boolean) {
  const [media, setMedia] = useState<Capture | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)
  const active = useRef<Job | null>(null)
  const object = useRef('')
  const supported = recordingSupported()

  const clear = useCallback(() => {
    if (object.current) URL.revokeObjectURL(object.current)
    object.current = ''
    setMedia(null)
    setError('')
  }, [])

  const finish = useCallback((job: Job, blob?: Blob, warning = '') => {
    if (job !== active.current) return
    active.current = null
    if (blob) {
      if (object.current) URL.revokeObjectURL(object.current)
      const capture = createCapture(blob)
      object.current = capture.url
      setMedia(capture)
    }
    setError(warning)
    setStatus('idle')
  }, [])

  const stop = useCallback(() => {
    if (!active.current) return
    setStatus('saving')
    active.current.stop()
  }, [])

  const record = useCallback(
    async (mic = false) => {
      const canvas = canvasRef.current
      if (active.current || !live || !canvas) return
      if (!supported) return setError('This browser can take photos only.')
      setStatus('starting')
      setSeconds(0)
      setError('')
      const job = videoJob(canvas, (blob, warning) => finish(job, blob, warning))
      active.current = job
      if ((await job.start(mic)) && active.current === job) setStatus('recording')
    },
    [canvasRef, finish, live, supported],
  )

  const snapshot = useCallback(() => {
    const canvas = canvasRef.current
    if (active.current || !live || !canvas) return
    const job = { stop: () => finish(job) }
    active.current = job
    setError('')
    setStatus('saving')
    try {
      canvas.toBlob(blob => {
        if (blob) finish(job, blob)
        else finish(job, undefined, 'Couldn’t save this photo. Try again.')
      }, 'image/png')
    } catch {
      finish(job, undefined, 'Couldn’t save this photo. Try again.')
    }
  }, [canvasRef, finish, live])

  useLayoutEffect(() => {
    if (!live) stop()
  }, [live, stop])

  useEffect(() => {
    if (status !== 'recording') return
    const started = performance.now()
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - started) / 1000)), 250)
    // Background tabs stop drawing video frames. Never continue capturing audio alone.
    const onVisibility = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    onVisibility()
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [status, stop])

  useEffect(() => {
    window.addEventListener('pagehide', stop)
    return () => {
      window.removeEventListener('pagehide', stop)
      const job = active.current
      active.current = null
      job?.stop()
      if (object.current) URL.revokeObjectURL(object.current)
    }
  }, [stop])

  return { media, status, seconds, supported, error, record, stop, snapshot, clear }
}
