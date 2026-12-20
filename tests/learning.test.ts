import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createParser } from '@openuidev/react-lang'
import { library } from '../src/ai/library'
import { localPlan, parsePlan } from '../src/ai/program'
import { boutique } from '../src/data/boutique'
import { analyze } from '../src/graph/analyze'
import { fileRoom, symbolRoom } from '../src/graph/layers'
import { checkChoice, decodeMission, goal, keyOf, missions } from '../src/graph/missions'
import { calls, outline } from '../src/graph/outline'
import { route } from '../src/graph/paths'

const context = { repo: 'test', branch: 'Local', sha: '', local: true }
test('file view distinguishes Go package calls from identically named helper scripts', async () => {
  const files = [
    {
      path: 'src/main.go',
      text: 'package main\nimport (\n"example.com/src/money"\n"example.com/src/wire"\n)\nfunc main(){money.Must()}',
    },
    { path: 'src/money/math.go', text: 'package money\nfunc Must(){}' },
    { path: 'src/wire.sh', text: 'echo hello' },
  ]
  const room = analyze(files, context)
  const part = { ...room.nodes[0], file: files[0].path, files: files.map(f => f.path) }
  const layer = await fileRoom(room, part, new AbortController().signal)
  assert.equal(layer.nodes.length, 3)
  assert.deepEqual(layer.edges, [
    { from: 'n0', to: 'n1', line: 6, proof: 'Go symbol · Must', path: 'src/main.go' },
  ])
})
test('method calls retain exact line numbers and ignore comments, quotes and ambiguous names', () => {
  const text = [
    'func (c *Cart) Pay(){',
    ' // charge()',
    ' s := "charge()"',
    ' c.charge()',
    ' verify()',
    '}',
    'func charge(){}',
    'func verify(){}',
    'func verify(){}',
  ].join('\n')
  const file = { ...boutique.nodes[0], file: 'cart.go' }
  const r = symbolRoom(boutique, file, text)
  assert.deepEqual(r.edges, [{ from: 's1', to: 's7', line: 4, proof: 'Call · charge', path: 'cart.go' }])
  assert.equal(r.nodes[0].end, 6)
  assert.throws(() => symbolRoom(boutique, file, '// empty'))
})
test('Python, C#, Go and TypeScript declarations preserve caller scopes', () => {
  for (const [path, text] of [
    ['a.ts', 'export const pay = async () => {\n return charge()\n}\nfunction charge() {}'],
    ['app.py', 'def pay():\n  return charge()\ndef charge():\n  pass'],
    ['app.cs', 'public void pay()\n{\n charge();\n}\nprivate void charge() {}'],
    ['app.go', 'func pay(){\n if charge() { return }\n}\nfunc charge() bool {return true}'],
  ]) {
    const symbols = outline(text, path)
    assert.deepEqual(
      symbols.map(s => s.name),
      ['pay', 'charge'],
      path,
    )
    assert.equal(calls(text, symbols)[0].target.name, 'charge', path)
  }
})
test('missions accept equal shortest paths and reject invalid choices or impossible challenges', () => {
  const path = route(boutique, 'web', 'payment')
  const list = missions(boutique, path)
  assert.equal(list.length, 4)
  for (const m of list) assert.deepEqual(decodeMission(boutique, keyOf(m)), m)
  assert.equal(decodeMission(boutique, 'route.payment.web'), undefined)
  assert.equal(decodeMission(boutique, 'impact.web.'), undefined)
  assert.ok(checkChoice(boutique, list[0], [], 'cart'))
  assert.equal(checkChoice(boutique, list[0], [], 'checkout'), '')
  const alt = { ...boutique, edges: [...boutique.edges, { from: 'cart', to: 'payment', path: '', proof: '' }] }
  assert.equal(checkChoice(alt, list[0], [], 'cart'), '')
  assert.equal(checkChoice(alt, list[0], ['cart'], 'payment'), '')
  assert.deepEqual(new Set(goal(boutique, list[1])), new Set(['cart', 'web', 'checkout']))
  assert.ok(checkChoice(boutique, list[1], ['cart'], 'cart'))
  assert.ok(checkChoice(boutique, list[1], [], 'payment'))
  assert.equal(checkChoice(boutique, list[1], [], 'web'), '')
})
test('OpenUI validates lesson IDs, notes, direction, fallback and quiz targets', () => {
  const ids = boutique.nodes.map(n => n.id),
    edges = boutique.edges.map(e => [e.from, e.to])
  const root = 'root = Board("Lesson","Ready",[a])\na = '
  for (const item of ['Challenge("payment","web")', 'Tour("x","payment")', 'ImpactQuiz("web")', 'Dive("unknown")'])
    assert.equal(parsePlan(root + item, ids, edges), '')
  const parser = createParser(library.toJSONSchema(), library.root)
  for (const text of [
    root + 'Tour("web","payment",["web|Start here","unknown|Ignore me"])',
    localPlan(boutique, 'Teach me from Frontend to Payment', ''),
    localPlan(boutique, 'Impact quiz about Redis', ''),
  ]) {
    const validated = parsePlan(text, ids, edges)
    assert.ok(validated && !validated.includes('Ignore me'))
    assert.deepEqual(parser.parse(validated).meta.errors, [])
  }
})
test('explicit type imports do not create TypeScript request paths', () => {
  const r = analyze(
    [
      { path: 'src/a.ts', text: 'import type { Input } from "./b"\nimport { run } from "./c"' },
      { path: 'src/b.ts', text: 'export interface Input {}' },
      { path: 'src/c.ts', text: 'export function run() {}' },
    ],
    context,
  )
  assert.equal(r.edges.length, 1)
  assert.equal(r.edges[0].line, 2)
})

import { githubRead } from '../src/lib/github-read'
test('GitHub retries a transient read once and respects rate limits and cancellation', async t => {
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    if (calls === 1) throw new TypeError('Failed to fetch')
    return new Response('', { status: calls === 2 ? 200 : 429 })
  })
  const controller = new AbortController()
  assert.equal((await githubRead('https://api.github.com', controller.signal)).status, 200)
  assert.equal((await githubRead('https://api.github.com', controller.signal)).status, 429)
  controller.abort()
  await assert.rejects(githubRead('https://api.github.com', controller.signal))
  assert.equal(calls, 3)
})
