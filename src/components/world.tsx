import { useEffect, useRef, useState } from 'react'
import { Focus, Plus, Minus, RotateCcw, Tags, Pause, Play, Scan, View } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import type { renderRoom } from '../scene/renderer'
import { IconButton } from './icon-button'
import { colors } from '../data/palette'
import { bounds, layout } from '../graph/layout'
import { linkId } from '../graph/paths'

export function World({ g }: { g: Game }) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef<ReturnType<typeof renderRoom> | null>(null)
  const state = useRef(g)
  state.current = g
  const [fallback, setFallback] = useState(false)
  const [ready, setReady] = useState(false)
  const [portrait, setPortrait] = useState(() => innerWidth < 600 && innerHeight > 525)
  useEffect(() => {
    const update = () => setPortrait(innerWidth < 600 && innerHeight > 525)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  useEffect(() => {
    let cancelled = false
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
        app.update(state.current.visual, state.current.motion)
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
  useEffect(() => ref.current?.update(g.visual, g.motion), [g.visual, g.motion, g.labels])
  const pos = layout(g.room, portrait),
    b = bounds(pos)
  const point = (id: string) => [
    ((pos[id][0] - b.x) / b.width) * 100 + 50,
    ((pos[id][1] - b.y) / b.height) * 100 + 50,
  ]
  return (
    <>
      <div className={'scene' + (fallback ? ' planar' : '')} ref={host} aria-label="Architecture map">
        {!ready && !fallback && <div className="loading">Building your room…</div>}
        {fallback && (
          <svg width="100%" height="100%">
            {g.room.edges.map(e => (
              <line
                key={linkId(e)}
                x1={point(e.from)[0] + '%'}
                y1={point(e.from)[1] + '%'}
                x2={point(e.to)[0] + '%'}
                y2={point(e.to)[1] + '%'}
                stroke={g.visual.hot.has(linkId(e)) ? g.visual.color : '#655493'}
                strokeWidth={2}
              />
            ))}
          </svg>
        )}
        {g.room.nodes.map(n => (
          <button
            key={n.id}
            data-node={n.id}
            className={
              'tag ' +
              (g.visual.failed.has(n.id) || g.visual.weakest === n.id
                ? 'broken'
                : g.visual.selected === n.id
                  ? 'selected'
                  : g.visual.emphasis && !g.visual.focus.has(n.id)
                    ? 'dim'
                    : '')
            }
            style={
              fallback
                ? { left: point(n.id)[0] + '%', top: point(n.id)[1] + '%' }
                : { display: g.labels ? '' : 'none', opacity: ready ? undefined : 0 }
            }
            onClick={() => g.choose(n.id)}
            title={n.name + ' · ' + n.language}
          >
            <i style={{ background: colors[n.shape] }} />
            {portrait && n.name === 'Recommendations' ? 'Recs' : n.name}
            {g.visual.weakest === n.id ? ' · Saturated' : ''}
          </button>
        ))}
      </div>
      {fallback ? (
        <span className="fallback">2D mode · WebGL unavailable</span>
      ) : (
        <div className="view-tools glass">
          <IconButton label="Zoom in (+)" icon={Plus} onClick={() => g.control('in')} />
          <button className="zoom" onClick={() => g.control('fit')} title="Fit to screen">
            {g.zoom}%
          </button>
          <IconButton label="Zoom out (−)" icon={Minus} onClick={() => g.control('out')} />
          <hr />
          <IconButton label="Reset view (R)" icon={RotateCcw} onClick={() => g.control('reset')} />
          <IconButton label="Top view" icon={View} onClick={() => g.control('overhead')} />
          <IconButton
            label="Toggle labels (L)"
            icon={Tags}
            aria-pressed={g.labels}
            onClick={() => g.label(!g.labels)}
          />
          <IconButton
            label={g.motion ? 'Pause traffic' : 'Resume traffic'}
            icon={g.motion ? Pause : Play}
            onClick={() => g.animate(!g.motion)}
          />
          <IconButton label="Hide or show panel" icon={Scan} onClick={() => g.show(!g.panel)} />
          {g.selected && <IconButton label="Focus component" icon={Focus} onClick={() => g.control('focus')} />}
        </div>
      )}
    </>
  )
}
