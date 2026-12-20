import { compose } from '../src/studio/composer'
import test from 'node:test'
import assert from 'node:assert/strict'
import { boutique } from '../src/data/boutique'
import { questions, guidedPlan } from '../src/guide/questions'
import { longest, route } from '../src/graph/paths'
import type { Room } from '../src/graph/types'

function ideas(room: Room, selected = '') {
  return questions({ room, selected, mode: 'explore', suggested: longest(room), path: [], failed: [] })
}
test('all suggested routes exist and selected-node suggestions use that node', () => {
  for (const node of boutique.nodes) {
    const items = ideas(boutique, node.id)
    assert.ok([items[0].from, items[0].to].includes(node.id))
    assert.equal(new Set(items.map(i => i.question)).size, items.length)
    for (const idea of items) {
      assert.ok(route(boutique, idea.from, idea.to).length)
      assert.ok(idea.question.length <= 400)
      assert.equal(guidedPlan(boutique, idea)?.mode, idea.mode)
    }
  }
})
test('isolated files get useful prompts without imaginary callers, traffic or outages', () => {
  const room: Room = {
    ...boutique,
    repo: 'demo/local',
    local: true,
    layer: 'files',
    nodes: [boutique.nodes[0]],
    edges: [],
  }
  const q = ideas(room)
  assert.ok(q.length)
  assert.ok(q.every(i => ['lesson', 'path'].includes(i.mode)))
  assert.ok(q.every(i => i.from === i.to))
})
test('same-name declarations have distinct paths and preserve node IDs', () => {
  const nodes = boutique.nodes.slice(0, 2).map((n, i) => ({ ...n, name: 'load', file: 'main.go', line: i + 10 }))
  const room: Room = {
    ...boutique,
    repo: 'demo/local',
    layer: 'symbols',
    nodes,
    edges: [{ from: nodes[0].id, to: nodes[1].id, path: 'main.go', proof: 'call' }],
  }
  const q = ideas(room, nodes[0].id)[0]
  assert.match(q.question, /L10.*L11/)
  assert.deepEqual(
    guidedPlan(room, q)?.ids,
    nodes.map(n => n.id),
  )
})

test('a generated response cannot silently substitute a different path or outage', () => {
  const picked = ideas(boutique).find(i => i.mode === 'path')!
  const base = guidedPlan(boutique, picked)!
  const raw = 'root = Studio("Question","Follow",[w,f])\nw = World("path","web","cart")\nf = Faults("cart")'
  assert.equal(compose(raw, boutique, picked.question, false, base), undefined)
  const correct = raw.replaceAll('cart', base.ids.at(-1)!)
  assert.equal(compose(correct, boutique, picked.question, false, base)?.fault, '')
})
