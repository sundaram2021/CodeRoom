import { preset } from './presets'
import { createLibrary, defineComponent, reactive } from '@openuidev/react-lang'
import { z } from 'zod/v4'
import type { FunctionComponent } from 'react'
import { useState } from 'react'
import { BookOpen, ArrowUp, CodeXml } from 'lucide-react'
import { Stage } from './stage'
import { Transport, SourceStrip } from './transport'
import { Basket, Faults, Capacity, Callers } from './experiments'
import { Coach, Challenge, Cluster, Compare, Neighbors } from './lessons'
import { Patch, Checklist } from './review'
import { useLabState, Lab } from './use-lab'
import { CodeView } from '../components/code-view'
import type { Tool } from './blueprint'

const world = defineComponent({
  name: 'World',
  description: 'Interactive 3D stage',
  props: z.object({ mode: z.string(), ids: z.array(z.string()) }),
  component: Stage,
})
const timeline = defineComponent({
  name: 'Timeline',
  description: 'Play, scrub or rewind',
  props: z.object({ step: z.number() }),
  component: Transport,
})
const evidence = defineComponent({
  name: 'Evidence',
  description: 'Source from this snapshot',
  props: z.object({ snippet: z.string(), label: z.string() }),
  component: ({ props }) => <SourceStrip {...props} />,
})
function define(name: Tool, component: FunctionComponent) {
  return defineComponent({ name, description: name + ' controls', props: z.object({}), component })
}
const tools = [
  define('Basket', Basket),
  define('Faults', Faults),
  define('Capacity', Capacity),
  define('Callers', Callers),
  define('Coach', Coach),
  define('Challenge', Challenge),
  define('Patch', Patch),
  define('Checklist', Checklist),
  define('Cluster', Cluster),
  define('Neighbors', Neighbors),
  define('Compare', Compare),
]
const root = defineComponent({
  name: 'Studio',
  description: 'An interactive investigation of a repository.',
  props: z.object({
    title: z.string(),
    summary: z.string(),
    world: world.ref,
    tools: z.array(z.union(tools.map(t => t.ref))),
    timeline: timeline.ref,
    evidence: evidence.ref,
    cursor: reactive(z.number()),
    fault: reactive(z.string()),
    rate: reactive(z.number()),
    rev: reactive(z.number()),
    presets: z.array(preset.ref),
    topic: reactive(z.string()),
  }),
  component: function Studio({ props, renderNode }) {
    const l = useLabState(props)
    const [question, set] = useState('')
    return (
      <Lab.Provider value={l}>
        <div className={'studio mode-' + l.p.mode}>
          <div className="lab-tools">
            <h4>
              <BookOpen size={14} /> {l.p.mode === 'review' ? 'Pull request' : l.p.mode + ' lab'}
            </h4>
            <h2>{props.title}</h2>
            <p>{props.summary}</p>
            <div className="lab-presets">{renderNode(props.presets)}</div>
            {renderNode(props.tools)}
          </div>
          {renderNode(props.world)}
          <div className="lab-bottom">
            {renderNode(props.timeline)}
            {renderNode(props.evidence)}
          </div>
          <form
            className="followup"
            onSubmit={e => {
              e.preventDefault()
              if (question.trim()) l.g.query(question)
              set('')
            }}
          >
            <CodeXml size={17} />
            <input
              id="ask"
              aria-label="Follow up"
              placeholder="Change this experiment…"
              value={question}
              onChange={e => set(e.target.value)}
              maxLength={400}
            />
            <button aria-label="Update workspace" disabled={!question.trim()}>
              <ArrowUp size={16} />
            </button>
          </form>
        </div>
        {l.reading && <CodeView room={l.r} spot={l.point} close={() => l.read(false)} />}
      </Lab.Provider>
    )
  },
})
export const studioLibrary = createLibrary({
  components: [root, world, timeline, evidence, preset, ...tools],
  root: 'Studio',
})
