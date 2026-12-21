import { useContext, createContext } from 'react'
import { Renderer, defineComponent, createLibrary } from '@openuidev/react-lang'
import { z } from 'zod/v4'
import { ArrowUpRight, Check } from 'lucide-react'
import { lenses, preset, sliders, styles, instruments, type Settings, type Slider } from '../camera/lenses'

type Control = { settings: Settings; update: (next: Settings, dismiss?: boolean) => void }
const Controls = createContext<Control | null>(null)

const look = defineComponent({
  name: 'Look',
  description: 'A camera preset with light and depth settings',
  props: z.object({
    name: z.string(),
    style: z.enum(styles),
    strength: z.number(),
    light: z.number(),
    warmth: z.number(),
  }),
  component: function Look({ props: p }) {
    const { settings, update } = useContext(Controls)!
    const active = settings.style === p.style
    return (
      <button
        className={'look ' + p.style}
        aria-label={p.name}
        aria-pressed={active}
        onClick={() =>
          update(
            {
              ...preset(p.style),
              relief: p.strength / 100,
              light: p.light / 100,
              warmth: p.warmth / 50 - 1,
            },
            true,
          )
        }
      >
        <i aria-hidden />
        <span>
          {p.name}
          <small>
            {lenses[p.style]} · Depth {p.strength}%
          </small>
        </span>
        {active ? <Check size={17} /> : <ArrowUpRight size={16} />}
      </button>
    )
  },
})
const director = defineComponent({
  name: 'Director',
  description: 'Frame-specific direction with instant camera looks',
  props: z.object({ observation: z.string(), tip: z.string(), looks: z.array(look.ref) }),
  component: ({ props: p, renderNode }) => (
    <div className="director-result">
      <strong>{p.observation}</strong>
      <p>{p.tip}</p>
      <div className="ai-looks">{renderNode(p.looks)}</div>
    </div>
  ),
})
const fader = defineComponent({
  name: 'Fader',
  description: 'Live control for one property of the 3D camera',
  props: z.object({ field: z.enum(Object.keys(sliders) as Slider[]) }),
  component: function Fader({ props: { field } }) {
    const { settings, update } = useContext(Controls)!
    const min = field === 'exposure' || field === 'warmth' ? -100 : 0
    const value = Math.round(settings[field] * 100)
    return (
      <label className="fader">
        {sliders[field]}
        <output>{value}</output>
        <input
          type="range"
          aria-label={sliders[field]}
          min={min}
          max="100"
          value={value}
          onChange={e => update({ ...settings, [field]: e.currentTarget.valueAsNumber / 100 })}
        />
      </label>
    )
  },
})
const deck = defineComponent({
  name: 'Deck',
  description: 'Tools available for the active lens',
  props: z.object({ tools: z.array(z.union([look.ref, fader.ref])) }),
  component: ({ props, renderNode }) => <div className="deck">{renderNode(props.tools)}</div>,
})
export const aiLibrary = createLibrary({ root: 'Director', components: [director, look] })
const deckLibrary = createLibrary({ root: 'Deck', components: [deck, look, fader] })

export function controlProgram(settings: Settings, lensesOpen: boolean) {
  const nodes = lensesOpen
    ? styles.map(s => 'Look("' + lenses[s] + '","' + s + '",' + Math.round(preset(s).relief * 100) + ',35,50)')
    : instruments(settings.style).map(key => 'Fader("' + key + '")')
  const keys = nodes.map((_, i) => 'item' + i)
  return ['root = Deck([' + keys.join(', ') + '])', ...nodes.map((s, i) => keys[i] + ' = ' + s)].join('\n')
}
export function ControlsUI(props: Control & { program?: string; lensesOpen?: boolean }) {
  return (
    <Controls.Provider value={props}>
      <Renderer
        library={props.program ? aiLibrary : deckLibrary}
        response={props.program || controlProgram(props.settings, !!props.lensesOpen)}
        publishObservability={false}
      />
    </Controls.Provider>
  )
}
