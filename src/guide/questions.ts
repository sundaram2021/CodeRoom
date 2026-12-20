import { incoming, longest, route, impact } from '../graph/paths'
import type { Room } from '../graph/types'
import type { Game } from '../hooks/use-playground'
import { design, supports, type Mode } from '../studio/blueprint'

export type Idea = {
  label: string
  question: string
  mode: Mode
  from: string
  to: string
  play?: boolean
  run?: () => void
}

export function prompts(room: Room) {
  const name = (id: string) => {
    const n = room.nodes.find(n => n.id === id)!
    const clash = room.nodes.some(x => x.name === n.name && x.id !== id)
    const file = n.file.split('/').slice(-2).join('/')
    return (clash ? file + (n.line ? ' L' + n.line : '') : n.name).slice(0, 70)
  }
  function item(mode: Mode, from: string, to: string, label: string, question: string, play = false): Idea {
    return { mode, from, to, label, question, play }
  }
  const explain = (id: string) => item('path', id, id, 'Explore ' + name(id), 'What does ' + name(id) + ' do?')
  const failure = (id: string) => {
    const q = room.layer ? 'What depends on ' + name(id) + '?' : 'What if ' + name(id) + ' fails?'
    return item('impact', id, id, q, q)
  }
  function path(ids: string[], title?: string) {
    const a = ids[0],
      b = ids.at(-1)!
    return item('path', a, b, title || 'Follow the path', 'How does ' + name(a) + ' reach ' + name(b) + '?', true)
  }
  function flow(ids: string[], rate = 800) {
    const a = ids[0],
      b = ids.at(-1)!
    return item(
      'flow',
      a,
      b,
      'Find the bottleneck',
      'Can ' + name(a) + ' handle ' + rate + ' requests/s to ' + name(b) + '?',
    )
  }
  function lesson(ids: string[]) {
    const a = ids[0],
      b = ids.at(-1)!
    const label = room.layer ? 'Teach me this map' : 'Teach me this repo'
    return item(
      'lesson',
      a,
      b,
      label,
      a === b ? 'Walk me through ' + name(a) : 'Walk me from ' + name(a) + ' to ' + name(b),
      true,
    )
  }
  return { name, item, explain, failure, path, flow, lesson }
}

export function questions(g: Pick<Game, 'room' | 'suggested' | 'mode' | 'selected' | 'path' | 'failed'>) {
  const { room, suggested, selected, mode } = g
  const { order, raft } = supports(room)
  const { item, explain, failure, path, flow, lesson } = prompts(room)
  const ideas: Idea[] = []
  const focus = mode === 'simulate' ? g.failed[0] : selected
  const first = focus || suggested[0]
  if (room.review)
    return [
      item('review', first, first, 'Review changes', 'What changed in PR #' + room.review.number + '?'),
      item('review', first, first, 'Check callers', 'Which callers should I test after this change?'),
    ]
  if (mode === 'trace' && g.path.length > 1) {
    if (!room.layer) ideas.push(flow(g.path))
    ideas.push(lesson(g.path))
  }
  if (!focus && order)
    ideas.push(item('order', 'web', 'payment', 'Run checkout lab', 'What happens when I place an order?', true))
  if (raft && (!focus || focus === raft.id))
    ideas.push(item('raft', raft.id, raft.id, 'Play Raft lab', 'How does Raft elect a leader?'))
  if (focus) {
    const calls = longest(room, focus)
    const caller = incoming(room, focus)[0]
    if (mode === 'simulate' && caller) ideas.push(failure(focus))
    if (calls.length > 1) ideas.push(path(calls))
    else if (caller) ideas.push(path([caller.from, focus]))
    ideas.push(explain(focus))
    if (caller) ideas.push(failure(focus))
    if (!room.layer && calls.length > 1) ideas.push(flow(calls))
  } else {
    if (!order) ideas.push(lesson(suggested))
    if (suggested.length > 1) ideas.push(path(suggested, order ? 'Trace checkout' : 'Trace a path'))
    const hub = room.nodes.map(n => ({ id: n.id, n: impact(room, [n.id]).length })).sort((a, b) => b.n - a.n)[0]
    if (hub.n > 1) ideas.push(failure(order ? 'redis' : hub.id))
    if (!room.layer && suggested.length > 1) ideas.push(flow(suggested))
    ideas.push(explain(first))
  }
  ideas.push(lesson(suggested))
  if (order)
    ideas.push(item('order', 'web', 'payment', 'Break shipping', 'What if shipping fails after payment?', true))
  return ideas.filter((i, n) => ideas.findIndex(o => o.question === i.question) === n)
}

export function guidedPlan(room: Room, idea: Idea) {
  if (!route(room, idea.from, idea.to).length) return
  const plan = design(room, idea.mode, idea.from, idea.to, idea.question)
  // File names such as failover.ts or stop.go are not requests to inject a fault.
  if (idea.mode === 'path' || idea.mode === 'flow') plan.fault = ''
  return plan
}
