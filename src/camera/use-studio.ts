import { useState, useRef, useEffect } from 'react'
import { useCamera, useRecorder } from '../capture'
import { preset, styles, type Settings } from './lenses'
import { useSurface } from './use-surface'
import { useGestures } from './use-gestures'

export const panels = { lenses: 'Lenses', tune: 'Adjust', director: 'AI director', setup: 'Camera settings' }
export function useStudio() {
  const camera = useCamera()
  const { video, facing } = camera
  const canvas = useRef<HTMLCanvasElement>(null)
  const [settings, apply] = useState(() => preset('natural'))
  const [panel, open] = useState<keyof typeof panels | null>(null)
  const [movie, mode] = useState(false)
  const [flip, setFlip] = useState(false)
  const [tracking, track] = useState(false)
  const [grid, showGrid] = useState(false)
  const [mic, audio] = useState(false)
  const [scan, inspect] = useState(false)
  const mirror = flip !== (facing === 'user')
  const surface = useSurface(canvas, video, { ...settings, scan, mirror })
  const ready = !!video && surface.depth === 'ready'
  const recorder = useRecorder(canvas, ready)
  const gestures = useGestures(video, mirror, tracking && ready, () => {
    if (!panel && !recorder.media) apply(preset(styles[(styles.indexOf(settings.style) + 1) % styles.length]))
  })
  function update(next: Settings, dismiss?: boolean) {
    apply(next)
    if (dismiss) open(null)
  }
  useEffect(() => {
    open(null)
    setFlip(false)
    if (!video) {
      audio(false)
      track(false)
      inspect(false)
    }
  }, [video])
  const busy = recorder.status !== 'idle'
  function shoot() {
    if (busy) return recorder.stop()
    if (movie) void recorder.record(mic)
    else recorder.snapshot()
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.repeat || e.code !== 'Space' || !ready || panel || recorder.media || e.target !== document.body) return
      e.preventDefault()
      shoot()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  return {
    canvas,
    camera,
    settings,
    update,
    panel,
    open,
    movie,
    mode,
    mirror,
    setFlip,
    grid,
    showGrid,
    tracking,
    track,
    mic,
    audio,
    scan,
    inspect,
    surface,
    ready,
    recorder,
    gestures,
    busy,
    shoot,
  }
}
export type Studio = ReturnType<typeof useStudio>
