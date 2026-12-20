import { TourPanel } from './tour'
import { Missions } from './missions'
import { Gamepad2, PanelLeftClose, Boxes, Route, FlaskConical, Sparkles, ArrowLeft, Info } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { Explorer, Inspector } from './explorer'
import { Trace, Simulation } from './lab'
import { IconButton } from './icon-button'
import { Answer } from '../ai/answer'

export function Sidebar({ g }: { g: Game }) {
  const n = g.room.nodes.find(n => n.id === g.selected)
  const [Icon, title] = g.question
    ? ([Sparkles, 'CodeRoom AI'] as const)
    : g.mode === 'missions'
      ? ([Gamepad2, 'Missions'] as const)
      : g.mode === 'trace'
        ? ([Route, g.tour ? 'Guided tour' : 'Trace request'] as const)
        : g.mode === 'simulate'
          ? ([FlaskConical, 'Simulate'] as const)
          : ([
              Boxes,
              g.room.layer === 'files' ? 'Files' : g.room.layer === 'symbols' ? 'Declarations' : 'Components',
            ] as const)
  return (
    <aside className="side">
      {g.room.layer && (
        <div className="crumbs">
          {g.layers.levels.map(({ room }, i) =>
            i === g.layers.levels.length - 1 ? (
              <strong className="elide" key={i}>
                {room.parent}
              </strong>
            ) : (
              <button className="link elide" key={i} onClick={() => g.layers.back(i)}>
                {room.parent ?? 'Map'} /
              </button>
            ),
          )}
        </div>
      )}
      <div className="panel-title">
        {g.question ? <IconButton label="Back" icon={ArrowLeft} onClick={() => g.ask('')} /> : <Icon size={18} />}
        {title}
        {!g.question && g.mode === 'explore' && <span>{g.room.nodes.length}</span>}
        <IconButton icon={PanelLeftClose} label="Close panel" onClick={() => g.show(false)} />
      </div>
      <div className="side-scroll" key={g.mode + g.selected + g.question}>
        {g.question ? (
          <Answer g={g} />
        ) : g.mode === 'missions' ? (
          <Missions g={g} />
        ) : g.mode === 'trace' ? (
          g.tour ? (
            <TourPanel g={g} />
          ) : (
            <Trace g={g} />
          )
        ) : g.mode === 'simulate' ? (
          <Simulation g={g} />
        ) : n ? (
          <Inspector g={g} node={n} />
        ) : (
          <Explorer g={g} />
        )}
      </div>
      <details className="stats">
        <summary>
          <i />
          {g.room.nodes.length} {g.room.layer ?? 'components'} <span>·</span> {g.room.edges.length} links
          <Info size={14} />
        </summary>
        <p>{g.room.note}</p>
      </details>
    </aside>
  )
}
