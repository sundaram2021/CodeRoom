import { PanelLeftClose, Boxes, Route, FlaskConical, Sparkles, ArrowLeft, Info } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { Explorer, Inspector } from './explorer'
import { Trace, Simulation } from './lab'
import { IconButton } from './icon-button'
import { Answer } from '../ai/answer'

export function Sidebar({ g }: { g: Game }) {
  const n = g.room.nodes.find(n => n.id === g.selected)
  const [Icon, title] = g.question
    ? ([Sparkles, 'CodeRoom AI'] as const)
    : g.mode === 'trace'
      ? ([Route, 'Trace request'] as const)
      : g.mode === 'simulate'
        ? ([FlaskConical, 'Simulate'] as const)
        : ([Boxes, 'Components'] as const)
  return (
    <aside className="side">
      <div className="panel-title">
        {g.question ? <IconButton label="Back" icon={ArrowLeft} onClick={() => g.ask('')} /> : <Icon size={18} />}
        {title}
        {!g.question && g.mode === 'explore' && <span>{g.room.nodes.length}</span>}
        <IconButton icon={PanelLeftClose} label="Close panel" onClick={() => g.show(false)} />
      </div>
      <div className="side-scroll" key={g.mode + g.selected + g.question}>
        {g.question ? (
          <Answer g={g} />
        ) : g.mode === 'trace' ? (
          <Trace g={g} />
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
          {g.room.nodes.length} components <span>·</span> {g.room.edges.length} links
          <Info size={14} />
        </summary>
        <p>{g.room.note}</p>
      </details>
    </aside>
  )
}
