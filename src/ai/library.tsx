import { createLibrary, defineComponent } from '@openuidev/react-lang'
import { Rate } from '../components/load-test'
import { useState } from 'react'
import { z } from 'zod/v4'
import { ArrowRight, FlaskConical, Route, FileCode2 } from 'lucide-react'
import { useControls, useNode, one, two } from './controls'
import { Dive, Tour, Challenge, ImpactQuiz } from './lessons'
import { impact, incoming, outgoing, route } from '../graph/paths'
import { SymbolIcon } from '../components/symbol'

const Inspect = defineComponent({
  name: 'Inspect',
  description: 'Select a component and inspect it.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls(),
      n = useNode(id)
    return (
      <button className="row widget" onClick={() => g.inspect(id)}>
        <SymbolIcon node={n} />
        {n.name}
        <ArrowRight size={15} />
      </button>
    )
  },
})
const Connections = defineComponent({
  name: 'Connections',
  description: 'Clickable callers and dependencies.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls(),
      n = useNode(id)
    return (
      <div className="widget">
        <b>{n.name}</b>
        {[incoming(g.room, id), outgoing(g.room, id)].map((edges, i) => (
          <section key={i}>
            <h4>
              {i ? 'Depends on' : 'Called by'} · {edges.length}
            </h4>
            {edges.map(e => {
              const other = g.room.nodes.find(n => n.id === (i ? e.to : e.from))!
              return (
                <button className="link" key={other.id} onClick={() => g.inspect(other.id)}>
                  <SymbolIcon node={other} />
                  {other.name}
                </button>
              )
            })}
          </section>
        ))}
      </div>
    )
  },
})
const TracePath = defineComponent({
  name: 'TracePath',
  description: 'Preview and animate a directed request.',
  props: two(),
  component: ({ props: { a, b } }) => {
    const g = useControls()
    const path = route(g.room, a, b)
    return (
      <div className="widget">
        <div className="steps">{path.map(id => g.room.nodes.find(n => n.id === id)!.name).join(' → ')}</div>
        <button className="primary" onClick={() => g.trace(a, b)}>
          <Route size={15} />
          Run trace
        </button>
      </div>
    )
  },
})
const Outage = defineComponent({
  name: 'Outage',
  description: 'Show risk and test an outage.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls(),
      node = useNode(id)
    const count = impact(g.room, [id]).length
    return (
      <div className="widget">
        <b>Stop {node.name}</b>
        <p>{count - 1} potentially affected upstream</p>
        <progress value={count} max={g.room.nodes.length} />
        <button className="primary" onClick={() => g.simulate([id])}>
          <FlaskConical size={15} />
          Simulate outage
        </button>
      </div>
    )
  },
})
const Compare = defineComponent({
  name: 'Compare',
  description: 'Compare two nodes by fan-in and fan-out.',
  props: two(),
  component: ({ props: { a, b } }) => {
    const g = useControls()
    return (
      <div className="widget">
        {[a, b].map((id, i) => (
          <button className="row compare" key={i} onClick={() => g.inspect(id)}>
            <b>{g.room.nodes.find(n => n.id === id)?.name}</b>
            {incoming(g.room, id).length} in · {outgoing(g.room, id).length} out
          </button>
        ))}
      </div>
    )
  },
})
const Source = defineComponent({
  name: 'Source',
  description: 'Browse files for this node.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls(),
      n = useNode(id)
    return (
      <button className="row widget" onClick={() => g.peek({ path: n.file, line: n.line })}>
        <FileCode2 size={15} />
        {n.file}
      </button>
    )
  },
})
const LoadTest = defineComponent({
  name: 'LoadTest',
  description: 'Try a request rate and tune replicas.',
  props: two(),
  component: ({ props: { a, b } }) => {
    const g = useControls()
    const [rate, setRate] = useState(800)
    if (g.room.layer) return null
    return (
      <div className="widget">
        <Rate value={rate} set={setRate} />
        <button
          className="primary"
          onClick={() => {
            g.load.setRate(rate)
            g.trace(a, b)
          }}
        >
          Load test · {rate}/s
        </button>
      </div>
    )
  },
})
const cards = [
  Dive,
  Tour,
  Challenge,
  ImpactQuiz,
  LoadTest,
  Inspect,
  Connections,
  TracePath,
  Outage,
  Compare,
  Source,
]
const Board = defineComponent({
  name: 'Board',
  description: 'A panel of interactive architecture widgets.',
  props: z.object({
    title: z.string(),
    summary: z.string(),
    items: z.array(
      z.union([
        Dive.ref,
        Tour.ref,
        Challenge.ref,
        ImpactQuiz.ref,
        LoadTest.ref,
        Inspect.ref,
        Connections.ref,
        TracePath.ref,
        Outage.ref,
        Compare.ref,
        Source.ref,
      ]),
    ),
  }),
  component: ({ props, renderNode }) => (
    <div className="board">
      <h2>{props.title}</h2>
      <p>{props.summary}</p>
      {renderNode(props.items)}
    </div>
  ),
})
export const library = createLibrary({ components: [Board, ...cards], root: 'Board' })
