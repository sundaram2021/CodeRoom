import { action, defineComponent, useTriggerAction } from '@openuidev/react-lang'
import { z } from 'zod/v4'
import { useLab } from './use-lab'
import { ArrowUpRight } from 'lucide-react'

export const preset = defineComponent({
  name: 'Preset',
  description: 'Set several lab values in one local action.',
  props: z.object({ label: z.string(), press: action() }),
  component: function Preset({ props }) {
    const fire = useTriggerAction(),
      lab = useLab()
    return (
      <button
        className="link"
        onClick={() => {
          lab.play(false)
          lab.recover('none')
          void fire(props.label, undefined, props.press)
        }}
      >
        {props.label}
        <ArrowUpRight size={13} />
      </button>
    )
  },
})
