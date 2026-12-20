import { bindings, addPreset } from './bindings'
import type { Room } from '../graph/types'
import { route } from '../graph/paths'
import { design, defaults, modes, type Design, type Mode, type Tool } from './blueprint'

// Rebuild every binding against the local graph. No model-generated HTML, URLs or expressions.
export function compose(text: string, room: Room, question: string, partial = false, guided?: Design) {
  const root = text.match(/^\s*root\s*=\s*Studio\((.*),\s*\[([\w,\s]+)\]\s*\)\s*$/m)
  if (!root) return
  try {
    const [title, summary] = JSON.parse('[' + root[1] + ']')
    if (typeof title !== 'string' || !title.trim() || typeof summary !== 'string') return
    const rows = new Map<string, [string, unknown[]]>()
    for (const line of text.split('\n')) {
      const m = line.trim().match(/^(\w+)\s*=\s*(\w+)\((.*)\)$/)
      if (!m || m[1] === 'root') continue
      rows.set(m[1], [m[2], JSON.parse('[' + m[3] + ']')])
    }
    const refs = root[2]
      .split(',')
      .map(k => rows.get(k.trim()))
      .slice(0, 10)
    if (!partial && refs.some(x => !x)) return
    const scene = refs.find(v => v?.[0] === 'World')
    if (!scene) return
    const [kind, a, b] = scene[1] as [Mode, string, string]
    const valid = (id: unknown) => room.nodes.some(n => n.id === id)
    if (!modes.includes(kind) || !valid(a) || !valid(b)) return
    if (['path', 'flow', 'lesson'].includes(kind) && !route(room, a, b).length) return
    const plan = design(room, kind, a, b, question)
    if (plan.mode !== kind) return
    // A picked question must keep its path even if the model supplies a different valid route.
    if (guided && (guided.mode !== kind || guided.ids.join('.') !== plan.ids.join('.'))) return
    const tools = new Set<Tool>()
    for (const ref of refs) {
      if (!ref) continue
      if (ref[0] === 'Preset') {
        addPreset(plan, ref[1])
        continue
      }
      const [name, args] = ref as [Tool, unknown[]]
      if (kind === 'review' && (name === 'Neighbors' || name === 'Compare')) continue
      if (
        !defaults[kind].includes(name) &&
        !(name === 'Compare' && plan.ids.length > 1) &&
        !['Coach', 'Neighbors'].includes(name)
      )
        continue
      if (
        name === 'Faults' &&
        typeof args[0] === 'string' &&
        plan.ids.includes(args[0]) &&
        (kind !== 'order' || plan.ids.indexOf(args[0]) > 1)
      )
        plan.fault = args[0]
      if (name === 'Capacity' && typeof args[0] === 'number' && Number.isFinite(args[0]))
        plan.rate = Math.max(1, Math.min(100000, Math.round(args[0])))
      if (name === 'Coach' && Array.isArray(args[0]))
        for (const note of args[0]) {
          if (typeof note !== 'string') continue
          const [id, msg] = note.split('|')
          if (valid(id) && msg) plan.notes[id] = msg.slice(0, 220)
        }
      tools.add(name)
    }
    if (!tools.size) return
    if (guided) {
      plan.fault = guided.fault
      plan.rate = guided.rate
    }
    for (const t of defaults[kind].slice(0, kind === 'path' ? 1 : 2)) tools.add(t)
    // A simulation should always open with its controls in view.
    const controls = kind === 'raft' ? ['Cluster' as const] : []
    return {
      ...plan,
      title: title.slice(0, 75),
      summary: summary.slice(0, 270),
      tools: [...new Set([...controls, ...tools])],
    }
  } catch {
    return
  }
}
export function compile(plan: Design) {
  const value = JSON.stringify
  const { labels, lines } = bindings(plan)
  return [
    'root = Studio(' +
      value(plan.title) +
      ', ' +
      value(plan.summary) +
      ', world, [' +
      plan.tools.map(t => 'tool' + t).join(', ') +
      '], timeline, evidence, $cursor, $fault, $rate, $rev, [' +
      labels.join(', ') +
      '], $topic)',
    '$topic = "elect"',
    '$cursor = ' + (plan.saved?.index ?? 0),
    '$fault = ' + value(plan.fault),
    '$rate = ' + plan.rate,
    '$rev = ' + (plan.saved?.rev ?? 1),
    'world = World(' + value(plan.mode) + ', ' + value(plan.ids) + ')',
    ...plan.tools.map(t => 'tool' + t + ' = ' + t + '()'),
    ...lines,
    'timeline = Timeline($cursor)',
    'source = Query("read_step", {step: $cursor, revision: $rev, topic: $topic}, {snippet: "", label: ""})',
    'evidence = Evidence(source.snippet, source.label)',
  ].join('\n')
}
