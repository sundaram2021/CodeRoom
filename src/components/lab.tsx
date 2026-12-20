import { Play, Pause, SkipForward, RotateCcw, ArrowDown, OctagonAlert, Check } from 'lucide-react'
import { SymbolIcon } from './symbol'
import { IconButton } from './icon-button'
import { Evidence } from './evidence'
import type { Game } from '../hooks/use-playground'
import { LoadTest } from './load-test'
import { walk } from '../graph/paths'

export function Trace({ g }: { g: Game }) {
  const { room, start, end, path, step, playing } = g
  const nodes = room.nodes
  function select(title: string, value: string, fn: (s: string) => void) {
    return (
      <label className="choose">
        {title}
        <select value={value} onChange={e => fn(e.target.value)}>
          {nodes.map(n => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <>
      <p>
        {room.layer ? 'Trace a static reference.' : 'Follow a request along the shortest directed path.'} Select a
        destination on the map.
      </p>
      {select('From', start, a => g.trace(a, end, false))}
      {select('To', end, b => g.trace(start, b, false))}
      {path.length < 2 ? (
        <p className="notice">
          {start === end ? 'Choose two different components.' : 'No directed path found in this snapshot.'}
        </p>
      ) : (
        <>
          <div className="bar">
            <button
              className="primary"
              onClick={() => {
                if (step === path.length - 1) g.seek(0)
                g.play(!playing)
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Pause' : step === path.length - 1 ? 'Replay' : 'Run trace'}
            </button>
            <IconButton
              label="Next hop"
              icon={SkipForward}
              disabled={step >= path.length - 1}
              onClick={() => {
                g.play(false)
                g.seek(step + 1)
              }}
            />
            <IconButton
              label="Restart trace"
              icon={RotateCcw}
              onClick={() => {
                g.play(false)
                g.seek(0)
              }}
            />
          </div>
          <h4>
            Request path · {path.length - 1} {path.length === 2 ? 'hop' : 'hops'}
          </h4>
          {path.map((id, i) => {
            const n = nodes.find(n => n.id === id)!
            const edge = room.edges.find(e => e.from === id && e.to === path[i + 1])
            return (
              <div key={id}>
                <button
                  className={'row hop ' + (step === i ? 'active' : '')}
                  onClick={() => {
                    g.play(false)
                    g.seek(i)
                  }}
                >
                  <SymbolIcon node={n} />
                  {n.name}
                  {step > i && <Check size={15} />}
                </button>
                {edge && (
                  <div className="between">
                    <ArrowDown size={14} />
                    <Evidence edge={edge} g={g} />
                  </div>
                )}
              </div>
            )
          })}
          <button className="secondary wide" onClick={() => g.teach(start, end)}>
            Play guided tour
          </button>
          {!room.layer && <LoadTest g={g} />}
        </>
      )}
      {g.sample && (
        <>
          <h4>Try a flow</h4>
          {[
            ['web', 'payment', 'Process a payment'],
            ['web', 'redis', 'Read a cart'],
            ['checkout', 'email', 'Confirm an order'],
          ].map(([a, b, label]) => (
            <button key={b} className="row" onClick={() => g.trace(a, b)}>
              {label}
            </button>
          ))}
        </>
      )}
    </>
  )
}
export function Simulation({ g }: { g: Game }) {
  const { nodes } = g.room
  return (
    <>
      <p>Switch off components to see which callers could be affected. This runs entirely in the playground.</p>
      <div className="metrics">
        <div>
          <b>{g.failed.length}</b>Offline
        </div>
        <div>
          <b>{g.affected.length - g.failed.length}</b>At risk
        </div>
        <div>
          <b>{nodes.length - g.affected.length}</b>Unaffected
        </div>
      </div>
      <div className="bar">
        <h4>Failure lab</h4>
        <button className="link" disabled={!g.failed.length} onClick={() => g.fail([])}>
          <RotateCcw size={13} />
          Restore all
        </button>
      </div>
      {nodes.map(n => {
        const down = g.failed.includes(n.id),
          risk = g.affected.includes(n.id) && !down
        const cause = g.failed.find(f => walk(g.room, n.id).has(f))
        return (
          <button
            key={n.id}
            className={'row fault ' + (down ? 'down' : risk ? 'risk' : '')}
            onClick={() => g.toggle(n.id)}
            role="switch"
            aria-checked={!down}
            title={
              risk ? 'Depends on ' + nodes.find(p => p.id === cause)?.name : down ? 'Restore' : 'Simulate failure'
            }
          >
            <SymbolIcon node={n} />
            <span className="elide">{n.name}</span>
            {risk && <OctagonAlert size={14} />}
            <span className="switch" />
          </button>
        )
      })}
      <p>Risk follows dependency paths back to callers. Redundancy and retries may change the real outcome.</p>
    </>
  )
}
