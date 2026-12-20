import type { Design } from './blueprint'

export type Preset = { label: string; target: string; fault: string; rate: number }
export function bindings(plan: Design) {
  const available = plan.presets ?? []
  const defaults: Preset[] = []
  if (plan.mode === 'order')
    defaults.push({ label: 'Recreate shipping error', target: 'shipping', fault: 'shipping', rate: plan.rate })
  if (plan.mode === 'flow')
    defaults.push({ label: '10× burst', target: plan.ids[0], fault: '', rate: Math.min(100000, plan.rate * 10) })
  if (plan.mode === 'lesson' && plan.ids.length > 1)
    defaults.push({ label: 'Jump to destination', target: plan.ids.at(-1)!, fault: '', rate: plan.rate })
  const presets = available.length ? available : defaults
  const labels = presets.map((_, i) => 'shortcut' + i)
  const lines = presets.map(({ label, target, fault, rate }, i) => {
    const index = plan.ids.indexOf(target)
    return (
      labels[i] +
      ' = Preset(' +
      JSON.stringify(label) +
      ', Action([@Set($fault, ' +
      JSON.stringify(fault) +
      '), @Set($rate, ' +
      rate +
      '), @Set($cursor, ' +
      index +
      ')]))'
    )
  })
  return { labels, lines }
}
export function addPreset(plan: Design, args: unknown[]) {
  const [label, target, fault, rate] = args
  if (!['order', 'flow', 'path', 'lesson'].includes(plan.mode)) return
  if (typeof label !== 'string' || !label.trim() || typeof target !== 'string' || !plan.ids.includes(target))
    return
  if (
    typeof fault !== 'string' ||
    (fault && (!plan.ids.includes(fault) || plan.ids.indexOf(fault) < plan.ids.indexOf(target)))
  )
    return
  if (fault && plan.mode === 'lesson') return
  if (fault && plan.mode === 'order' && plan.ids.indexOf(fault) < 2) return
  if (!Number.isInteger(rate) || Number(rate) < 1 || Number(rate) > 100000) return
  plan.presets ??= []
  if (plan.presets.length < 3) plan.presets.push({ label: label.slice(0, 40), target, fault, rate: Number(rate) })
}
