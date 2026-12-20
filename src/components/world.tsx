import { CameraMenu } from './camera-menu'
import { useScene } from '../hooks/use-scene'
import { CodeXml, Focus, Plus, Minus, RotateCcw, Tags, Pause, Play, Scan, View } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { IconButton } from './icon-button'
import { colors } from '../data/palette'
import { bounds, layout } from '../graph/layout'
import { linkId } from '../graph/paths'

export function World({ g }: { g: Game }) {
  const { host, ready, available, fallback, lens, enable, isolated, portrait } = useScene(g)
  const pos = layout(g.room, portrait),
    b = bounds(pos)
  const point = (id: string) => [
    ((pos[id][0] - b.x) / b.width) * 100 + 50,
    ((pos[id][1] - b.y) / b.height) * 100 + 50,
  ]
  return (
    <>
      <div
        className={
          'scene' +
          (isolated ? ' isolated' : '') +
          (g.room.layer ? ' code-scene' : '') +
          (fallback ? ' planar' : '')
        }
        ref={host}
        aria-label="Architecture map"
      >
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
                stroke={g.visual.hot.has(linkId(e)) ? g.visual.color : '#598589'}
                strokeWidth={2}
              />
            ))}
          </svg>
        )}
        {g.room.edges.map((e, i) => {
          const title =
            g.room.nodes.find(n => n.id === e.from)?.name +
            ' → ' +
            g.room.nodes.find(n => n.id === e.to)?.name +
            ' · ' +
            e.path +
            ':' +
            e.line
          return (
            <button
              key={i}
              data-route={i}
              title={title}
              aria-label={title}
              className="line-pin"
              onClick={() => g.peek(e)}
            >
              L{e.line}
            </button>
          )
        })}
        {g.room.nodes.map(n => (
          <button
            key={n.id}
            data-node={n.id}
            data-leader={g.visual.leader === n.id || undefined}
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
            onDoubleClick={() => {
              if (!g.room.stage && g.mode === 'explore' && !g.room.layer) void g.layers.open(n.id)
            }}
            title={n.name + ' · ' + n.language}
          >
            {g.room.stage === 'raft' ? null : g.mode === 'trace' && g.path.includes(n.id) ? (
              <b>{g.path.indexOf(n.id) + 1}</b>
            ) : g.missions.found.includes(n.id) ? (
              <b>✓</b>
            ) : (
              <i style={{ background: colors[n.shape] }} />
            )}
            {portrait && n.name === 'Recommendations' ? 'Recs' : n.name}
            {g.room.stage === 'raft' &&
              ' · ' +
                (g.visual.failed.has(n.id)
                  ? 'Isolated'
                  : g.visual.leader === n.id
                    ? 'Leader'
                    : 'Log ' + g.visual.log[g.path.indexOf(n.id)])}
            {g.mode === 'simulate' && g.failed.includes(n.id) ? ' · Off' : ''}
            {g.mode === 'simulate' && g.affected.includes(n.id) && !g.failed.includes(n.id) ? ' · Risk' : ''}
            {g.visual.weakest === n.id ? ' · Saturated' : ''}
          </button>
        ))}
      </div>
      {!g.room.stage && available && !fallback && (
        <button
          className="glass lens"
          aria-label="Code lens"
          aria-pressed={isolated}
          onClick={() => enable(!lens)}
          title="Isolate this path and read the source on each connection"
        >
          <CodeXml size={16} />
          <span>Code lens</span>
        </button>
      )}
      {g.room.stage ? null : fallback ? (
        <span className="fallback">2D mode · WebGL unavailable</span>
      ) : (
        <CameraMenu>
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
        </CameraMenu>
      )}
    </>
  )
}
