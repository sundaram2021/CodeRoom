import { z } from 'zod/v4'
import { defineComponent } from '@openuidev/react-lang'
import { Crosshair, Gamepad2, Play } from 'lucide-react'
import { DiveButton } from '../components/dive'
import { Evidence } from '../components/evidence'
import { nameOf } from '../graph/missions'
import { impact, route } from '../graph/paths'
import { useControls, one, two, useNode } from './controls'

export const Dive = defineComponent({
  name: 'Dive',
  description: 'Inspect source layers.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls(),
      node = useNode(id)
    return (
      <div className="widget">
        <b>{node.name}</b>
        <DiveButton g={g} node={node} />
      </div>
    )
  },
})
export const Tour = defineComponent({
  name: 'Tour',
  description: 'Guided code walkthrough on the map.',
  props: two().extend({ notes: z.array(z.string()).optional() }),
  component: ({ props: { a, b, notes = [] } }) => {
    const g = useControls()
    const path = route(g.room, a, b)
    return (
      <div className="widget">
        <b>Guided tour · {path.length} stops</b>
        {path.map((id, i) => {
          const e = g.room.edges.find(l => l.from === id && l.to === path[i + 1])
          return (
            <div key={id} className="tour-stop">
              <span className="elide">
                {i + 1}. {nameOf(g.room, id)}
              </span>
              {e && <Evidence edge={e} g={g} />}
            </div>
          )
        })}
        <button
          className="primary"
          onClick={() => {
            g.teach(a, b, Object.fromEntries(notes.map(s => s.split('|', 2))))
          }}
        >
          <Play size={15} />
          Play tour
        </button>
      </div>
    )
  },
})
export const Challenge = defineComponent({
  name: 'Challenge',
  description: 'Rebuild a path using the map.',
  props: two(),
  component: ({ props: { a, b } }) => {
    const g = useControls()
    return (
      <div className="widget">
        <b>Path challenge · {route(g.room, a, b).length - 1} hops</b>
        <p>
          Find your way from {nameOf(g.room, a)} to {nameOf(g.room, b)}.
        </p>
        <button className="primary" onClick={() => g.begin({ type: 'route', a, b })}>
          <Gamepad2 size={16} />
          Start mission
        </button>
      </div>
    )
  },
})
export const ImpactQuiz = defineComponent({
  name: 'ImpactQuiz',
  description: 'Find upstream dependencies.',
  props: one(),
  component: ({ props: { id } }) => {
    const g = useControls()
    return (
      <div className="widget">
        <b>Who relies on {nameOf(g.room, id)}?</b>
        <p>Find {impact(g.room, [id]).length - 1} upstream nodes.</p>
        <button className="primary" onClick={() => g.begin({ type: 'impact', a: id, b: '' })}>
          <Crosshair size={16} />
          Play impact quiz
        </button>
      </div>
    )
  },
})
