import { useState, useRef, useEffect } from 'react'
import type { Game } from './use-playground'
import type { renderRoom } from '../scene/renderer'

export function useScene(g: Game) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef<ReturnType<typeof renderRoom> | null>(null)
  const state = useRef(g)
  state.current = g
  const [fallback, setFallback] = useState(false)
  const [lens, enable] = g.lens
  const available =
    (g.mode === 'explore' && g.selected && g.visual.hot.size > 0) || (g.mode === 'trace' && g.path.length > 1)
  const isolated = !!available && lens && !fallback
  const [ready, setReady] = useState(false)
  const [portrait, setPortrait] = useState(() => innerWidth < 600 && innerHeight > 525)
  useEffect(() => {
    const update = () => setPortrait(innerWidth < 600 && innerHeight > 525)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  useEffect(() => {
    let cancelled = false
    setReady(false)
    setFallback(false)
    const el = host.current!
    const lost = () => {
      if (cancelled) return
      ref.current?.destroy()
      ref.current = null
      g.view.current = null
      setFallback(true)
    }
    import('../scene/renderer')
      .then(({ renderRoom }) => {
        if (cancelled) return
        const app = renderRoom(el, g.room, portrait, id => state.current.choose(id), g.setZoom)
        ref.current = g.view.current = app
        app.update(state.current.visual, state.current.motion, isolated)
        el.querySelector('canvas')?.addEventListener('webglcontextlost', lost, { once: true })
        setReady(true)
      })
      .catch(e => {
        if (!cancelled) {
          console.warn('Using planar map', e)
          lost()
        }
      })
    return () => {
      cancelled = true
      ref.current?.destroy()
      ref.current = null
      g.view.current = null
    }
  }, [g.room, portrait])
  useEffect(
    () => ref.current?.update(g.visual, g.motion, isolated),
    [g.visual, g.motion, g.labels, isolated, ready],
  )
  useEffect(() => {
    if (ready && g.follow && g.mode === 'trace' && g.path[g.step]) g.control('follow', g.path[g.step])
  }, [ready, g.follow, g.step, g.path, g.mode])
  return { host, ready, available, fallback, lens, enable, isolated, portrait }
}
