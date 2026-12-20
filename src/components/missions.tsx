import { MissionArt } from './mission-art'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Crosshair,
  Gamepad2,
  Lightbulb,
  Route,
  Trophy,
  Unplug,
  X,
} from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { keyOf, nameOf, type Mission } from '../graph/missions'
import { route } from '../graph/paths'
import { IconButton } from './icon-button'
import { Evidence } from './evidence'
import { SymbolIcon } from './symbol'

function title(g: Game, m: Mission) {
  if (m.type === 'hunt') return 'Find the source'
  const name = nameOf(g.room, m.type === 'route' ? m.b : m.a)
  if (m.type === 'impact') return 'Who needs ' + name + '?'
  if (g.sample && m.b === 'payment') return 'Deliver the order'
  return 'Reach ' + name
}
export function Launch({ g }: { g: Game }) {
  const { list, wins } = g.missions
  if (!list.length) return null
  const count = list.filter(m => wins.includes(keyOf(m))).length
  return (
    <button className="launch" onClick={() => g.change('missions')}>
      <MissionArt />
      <span>
        <Gamepad2 size={16} />
        {count} / {list.length} completed
      </span>
      <strong>
        Play missions <ArrowRight size={16} />
      </strong>
    </button>
  )
}
function instruction(g: Game, m: Mission) {
  const { current, found, targets } = g.missions
  if (m.type === 'impact')
    return (
      'Select the ' +
      (targets.length - found.length) +
      ' remaining nodes that depend on ' +
      nameOf(g.room, m.a) +
      ', directly or indirectly.'
    )
  if (m.type === 'hunt') {
    const n = g.room.nodes.find(x => x.id === m.a)!
    return 'Find the ' + n.language + ' node for ' + n.file + (n.line ? ' at line ' + n.line : '') + '.'
  }
  return 'From ' + nameOf(g.room, current) + ', pick the next stop toward ' + nameOf(g.room, m.b) + '.'
}
export function Missions({ g }: { g: Game }) {
  const { list, wins, active, done, found, targets, current, next, choose } = g.missions
  if (!active)
    return (
      <>
        <div className="mission-banner">
          <Trophy size={20} />
          {wins.length * 100} XP
        </div>
        <h2>Learn by playing</h2>
        <p>Solve each mission on the 3D map. Use the source clues to check your choices.</p>
        {!list.length && (
          <p className="notice">This view has one node. Open its source or return to a larger map.</p>
        )}
        {list.map(m => {
          const won = wins.includes(keyOf(m))
          const Icon = won ? Check : m.type === 'route' ? Route : m.type === 'impact' ? Unplug : Crosshair
          return (
            <button className={'task' + (won ? ' solved' : '')} key={keyOf(m)} onClick={() => g.begin(m)}>
              <Icon size={18} />
              <span>
                {title(g, m)}
                <small>
                  {m.type === 'route'
                    ? nameOf(g.room, m.a) + ' → ' + nameOf(g.room, m.b)
                    : m.type === 'impact'
                      ? 'Trace dependencies in reverse'
                      : 'Use a file clue'}
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
          )
        })}
        <small>
          100 XP per unique mission.{' '}
          {g.room.local ? 'Local progress lasts for this session.' : 'Progress saved on this device.'}
        </small>
      </>
    )
  const clue = g.room.edges.find(e => e.from === current && e.to === next)
  return (
    <>
      <button className="link" onClick={() => g.change('missions')}>
        ← All missions
      </button>
      <h2>{title(g, active)}</h2>
      <p>{done ? 'Mission complete. Review the source behind your choices.' : instruction(g, active)}</p>
      <progress className="mission-progress" value={found.length} max={targets.length} />
      {clue && (
        <div className="widget">
          <b>Source clue</b>
          <p>{clue.proof}</p>
          <Evidence g={g} edge={clue} />
        </div>
      )}
      {found.map((id, i) => {
        const path = active.type === 'impact' ? route(g.room, id, active.a) : [found[i - 1] ?? active.a, id]
        const e = g.room.edges.find(e => e.from === path[0] && e.to === path[1])
        return (
          <div key={id} className="solved-row">
            <Check size={15} />
            {nameOf(g.room, id)}
            {e && <Evidence g={g} edge={e} />}
          </div>
        )
      })}
      {done ? (
        <button className="primary wide" onClick={() => review(g, active)}>
          Review in playground
        </button>
      ) : (
        <>
          <h4>Pick on the map or here</h4>
          {g.room.nodes
            .filter(n => !found.includes(n.id))
            .map(n => (
              <button key={n.id} className="row node" onClick={() => choose(n.id)}>
                <SymbolIcon node={n} />
                <span className="elide">{n.name}</span>
              </button>
            ))}
        </>
      )}
    </>
  )
}
function review(g: Game, m: Mission) {
  if (m.type === 'route') g.trace(m.a, m.b)
  if (m.type === 'impact') g.simulate([m.a])
  if (m.type === 'hunt') g.inspect(m.a)
}
export function MissionDock({ g }: { g: Game }) {
  const { active, targets, done, found, feedback, hint, reveal, next, wins } = g.missions
  if (!active) return null
  return (
    <div className={'mission-dock glass' + (done ? ' won' : '')} aria-live="polite">
      {done ? (
        <Trophy size={24} />
      ) : (
        <b>
          {found.length}/{targets.length}
        </b>
      )}
      <div>
        <strong>{done ? 'Mission complete · ' + wins.length * 100 + ' XP' : instruction(g, active)}</strong>
        {done ? (
          <button className="link" onClick={() => review(g, active)}>
            Replay in playground <ArrowRight size={14} />
          </button>
        ) : (
          <small>
            {hint && next ? 'Try ' + nameOf(g.room, next) + '.' : feedback || 'Select a model or its label.'}
          </small>
        )}
      </div>
      {!done && <IconButton icon={Lightbulb} label="Show hint" onClick={() => reveal(!hint)} />}
      <IconButton icon={done ? ChevronRight : X} label="All missions" onClick={() => g.change('missions')} />
    </div>
  )
}
