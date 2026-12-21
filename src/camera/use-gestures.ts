import { useEffect, useRef, useState } from 'react'

export function useGestures(video: HTMLVideoElement | null, mirror: boolean, active: boolean, pinch: () => void) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const action = useRef(pinch)
  action.current = pinch
  const [status, set] = useState('')
  useEffect(() => {
    const node = canvas.current
    set('')
    if (!video || !active || !node) return
    let disposed = false,
      stop: (() => void) | undefined
    set('Loading tracking…')
    import('../tracking/live-tracking')
      .then(({ startTracking }) => {
        if (disposed) return
        stop = startTracking(video, node, {
          mirror,
          onPinch: () => action.current(),
          onStatus: (s, detail) => {
            if (!disposed)
              set(
                s === 'error'
                  ? detail || 'Tracking unavailable'
                  : s === 'ready'
                    ? 'Pinch to switch lenses'
                    : 'Loading tracking…',
              )
          },
        })
      })
      .catch(() => {
        if (!disposed) set('Tracking unavailable')
      })
    return () => {
      disposed = true
      stop?.()
    }
  }, [video, mirror, active])
  return { canvas, status }
}
