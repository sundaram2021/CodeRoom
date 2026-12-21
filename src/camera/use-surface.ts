import { useEffect, useRef, useState, type RefObject } from 'react'
import type { DepthFrame } from '../depth/live-depth'
import type { createView } from '../lens/device'
import type { LensSettings } from '../lens/live-lens'

export function useSurface(
  canvas: RefObject<HTMLCanvasElement | null>,
  video: HTMLVideoElement | null,
  settings: LensSettings,
) {
  const current = useRef(settings)
  current.current = settings
  const [depth, change] = useState<'loading' | 'ready' | 'error'>('loading')
  const [phase, show] = useState('')
  const [slow, setSlow] = useState(false)
  const [reason, explain] = useState('')
  const [attempt, bump] = useState(0)
  useEffect(() => {
    change('loading')
    explain('')
    setSlow(false)
    show('Starting camera')
    const element = canvas.current
    if (!video || !element) return
    let stopped = false,
      raf = 0,
      lost = false,
      delayed = false,
      seen = 0
    let lens: ReturnType<typeof createView> | undefined,
      frame: DepthFrame | undefined,
      end: (() => void) | undefined
    function fail(message: string) {
      if (stopped) return
      explain(message)
      change('error')
      end?.()
    }
    function draw() {
      if (stopped || lost || !video) return
      const stale = !!frame && performance.now() - frame.timestamp > 4000
      if (stale !== delayed) {
        setSlow(stale)
        delayed = stale
      }
      if (frame && !document.hidden && video.readyState >= 2) {
        try {
          lens?.draw(current.current, frame)
          if (!seen) {
            change('ready')
            seen = 1
          }
        } catch {
          fail('The 3D renderer could not draw a frame.')
          return
        }
      } else seen = 0
      raf = requestAnimationFrame(draw)
    }
    async function connect() {
      const renderer = import('../lens/device')
      const { startDepth } = await import('../depth/live-depth')
      if (stopped) return
      end = startDepth(
        video!,
        next => {
          frame = next
        },
        (status, detail) => {
          if (status === 'loading') show(detail || 'Loading on-device model')
          if (status === 'error') {
            cancelAnimationFrame(raf)
            fail(detail ?? 'Depth unavailable.')
          }
        },
      )
      const { createView } = await renderer
      if (stopped) return
      lens = createView(element!, video!, value => {
        lost = value
        if (value) {
          cancelAnimationFrame(raf)
          fail('The graphics context was interrupted.')
        } else if (!stopped) bump(a => a + 1)
      })
      draw()
    }
    connect().catch(() => fail('Could not start 3D. Enable WebGL 2 and check your connection.'))
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      end?.()
      lens?.dispose()
    }
  }, [video, canvas, attempt])
  return { depth, slow, phase, reason, retry: () => bump(n => n + 1) }
}
