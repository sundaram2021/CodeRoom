import { useState } from 'react'
import { incoming, outgoing } from '../graph/paths'
import { describe } from '../graph/layers'
import { useLab } from './use-lab'
import { CheckCircle2, Circle, ShieldCheck } from 'lucide-react'

export function Coach() {
  const l = useLab(),
    { g, p, ids, selected } = l
  const id = l.raft ? p.ids[0] : selected.id
  const node = l.r.nodes.find(n => n.id === id)
  return (
    <section className="instrument">
      <h4>{l.raft ? 'Raft in this repo' : selected.name}</h4>
      <p>{p.notes[id] ?? (node ? describe(l.r, node) : 'Read the related code below.')}</p>
      {node && !l.raft && p.mode !== 'review' && (
        <button className="link" onClick={() => (g.room.layer === 'symbols' ? l.read(true) : g.layers.open(id))}>
          Explore {node.name} →
        </button>
      )}
      {p.mode === 'lesson' && ids.length > 1 && (
        <button className="secondary wide" onClick={() => g.teach(ids[0], ids.at(-1)!, p.notes)}>
          Guided walkthrough
        </button>
      )}
    </section>
  )
}
export function Challenge() {
  const l = useLab()
  const [answer, pick] = useState('')
  if (l.raft) {
    return (
      <section className="instrument">
        <h4>Lab objectives</h4>
        {['Elect a leader', 'Commit a log entry', 'Isolate three voters', 'Reunite and elect'].map((step, i) => {
          const Done = l.cluster.achievements & (1 << i) ? CheckCircle2 : Circle
          return (
            <div className="goal" key={step}>
              <Done size={15} />
              {step}
            </div>
          )
        })}
      </section>
    )
  }
  if (l.order)
    return (
      <section className="instrument">
        <h4>Predict the outcome</h4>
        <p>Shipping fails after a successful charge. What happens to the cart in this code?</p>
        <div className="toggles">
          {['Stays full', 'Clears'].map(s => (
            <button key={s} onClick={() => pick(s)}>
              {s}
            </button>
          ))}
        </div>
        {answer && (
          <small>
            {answer === 'Stays full'
              ? 'Correct. Line 260 returns before cleanup on line 263.'
              : 'Try again. Follow the return on line 260.'}
          </small>
        )}
      </section>
    )
  const impact = l.p.mode === 'impact'
  if (l.ids.length === 1)
    return (
      <button className="secondary wide" onClick={() => l.g.begin({ type: 'hunt', a: l.id, b: '' })}>
        Find this file
      </button>
    )
  return (
    <button
      className="primary wide"
      onClick={() => l.g.begin({ type: impact ? 'impact' : 'route', a: l.ids[0], b: impact ? '' : l.ids.at(-1)! })}
    >
      <ShieldCheck size={16} />
      {impact ? 'Play impact quiz' : 'Try it yourself'}
    </button>
  )
}
export function Neighbors() {
  const { r, id: selected, g, p, raft } = useLab()
  const id = raft ? p.ids[0] : selected
  return (
    <section className="instrument">
      {[incoming(r, id), outgoing(r, id)].map((edges, i) => (
        <div key={i}>
          <h4>
            {i ? 'Depends on' : 'Called by'} · {edges.length}
          </h4>
          {edges.map(e => (
            <button className="row elide" key={e.from + e.to} onClick={() => g.peek(e)}>
              {r.nodes.find(n => n.id === (i ? e.to : e.from))!.name} <span className="mono">L{e.line}</span>
            </button>
          ))}
        </div>
      ))}
    </section>
  )
}
export function Compare() {
  const { r, ids } = useLab()
  return (
    <section className="instrument">
      <h4>Compare endpoints</h4>
      {[...new Set([ids[0], ids.at(-1)!])].map(id => (
        <div key={id} className="bar">
          <strong className="elide">{r.nodes.find(n => n.id === id)?.name}</strong>
          <small>
            {incoming(r, id).length} in · {outgoing(r, id).length} out
          </small>
        </div>
      ))}
    </section>
  )
}
export function Cluster() {
  const { cluster: s, vote, index, seek } = useLab()
  const state = (i: number) => (s.offline.includes(i) ? 'Isolated' : s.leader === i ? 'Leader' : 'Follower')
  return (
    <section className="instrument">
      <h4>Five voters · majority 3</h4>
      {s.log.map((n, i) => (
        <button key={i} className="bar voter" aria-pressed={index === i} onClick={() => seek(i)}>
          Node {i + 1}
          <span>{state(i)}</span>
          <span className="mono">Log {n}</span>
        </button>
      ))}
      <div className="toggles">
        <button onClick={() => vote('elect')}>Elect #{index + 1}</button>
        <button onClick={() => vote('toggle')}>
          {s.offline.includes(index) ? 'Reconnect' : 'Isolate'} #{index + 1}
        </button>
        <button onClick={() => vote('append')}>Append entry</button>
        <button onClick={() => vote('heal')}>Heal network</button>
        <button onClick={() => vote('reset')}>Reset</button>
      </div>
      <small>
        Term {s.term} · {s.votes} votes · {s.commits} committed. A simplified quorum exercise, independent of the
        live cluster.
      </small>
    </section>
  )
}
