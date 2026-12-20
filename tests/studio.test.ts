import test from 'node:test'
import assert from 'node:assert/strict'
import { createParser } from '@openuidev/react-lang'
import { studioLibrary } from '../src/studio/library'
import { design } from '../src/studio/blueprint'
import { compile, compose } from '../src/studio/composer'
import { boutique as room } from '../src/data/boutique'
import { pressure, outcome } from '../src/studio/execution'
import { start, transition } from '../src/studio/raft'
import { analyze } from '../src/graph/analyze'
import { parsePull } from '../src/lib/review'
import { resilient, Temporary } from '../server/retry'
import { viewSchema } from '../src/pair/view-schema'
import { restore } from '../src/studio/bookmark'
const prompt =
  'root = Studio("Example","Short",[a,b])\na = World("path","web","payment")\nb = Coach(["checkout|Continue","unknown|Discard"])'
test('compiled workspaces validate against the OpenUI component library', () => {
  for (const mode of ['order', 'impact', 'path', 'lesson', 'flow'] as const) {
    const plan = design(room, mode, 'web', 'payment', '')
    const parsed = createParser(studioLibrary.toJSONSchema(), studioLibrary.root).parse(compile(plan))
    assert.deepEqual(parsed.meta.errors, [])
    assert.ok(parsed.root)
  }
})
test('reject unknown graph IDs, reversed paths, missing tools and untrusted expressions', () => {
  assert.deepEqual(compose(prompt, room, '')?.notes, { checkout: 'Continue' })
  for (const bad of [
    prompt.replace('web', 'absent'),
    prompt.replace('"web","payment"', '"payment","web"'),
    prompt.replace('[a,b]', '[a,b,c]'),
    prompt.replace('Coach', 'Query'),
    prompt.replace('Coach([', 'Coach(@Run(['),
  ])
    assert.equal(compose(bad, room, ''), undefined)
})
test('alias calls and JSX resolve to execution evidence instead of the import statement', () => {
  const files = [
    {
      path: 'src/start.tsx',
      text: 'import { send as call } from "./io"\nimport { Badge } from "./ui"\ncall()\nreturn <Badge />',
    },
    { path: 'src/io.ts', text: 'export function send() {}' },
    { path: 'src/ui.tsx', text: 'export function Badge() {}' },
  ]
  const result = analyze(files, { repo: 'test', sha: 'abc', branch: 'main' }, true)
  assert.deepEqual(
    result.edges.map(e => e.line),
    [3, 4],
  )
})
test('checkout charges before shipping and isolates recovery from actual behavior', () => {
  const ids = design(room, 'order', 'web', 'payment', '').ids
  assert.equal(outcome(ids, 'payment', 2, 'none', true).charged, false)
  assert.equal(outcome(ids, 'shipping', 3, 'none', true).charged, true)
  assert.equal(outcome(ids, 'shipping', 3, 'refund', true).refund, true)
  assert.equal(outcome(ids, 'cart', 4, 'none', true).last, 5)
  assert.equal(outcome(ids, 'email', 5, 'none', true).stop, false)
})
test('burst simulation conserves requests through overload, caches and outages', () => {
  for (const rate of [123, 800, 100000])
    for (const fault of ['', 'checkout', 'payment'])
      for (const hit of [0, 30, 100]) {
        const v = pressure(room, ['web', 'checkout', 'payment'], rate, {}, fault, 200, hit)
        assert.equal(v.handled + v.dropped + v.waiting, rate)
      }
})
test('capacity suggestions target the stage limiting throughput, accounting for cache hits', () => {
  const run = (copies: Record<string, number>, cache = 0) =>
    pressure(room, ['web', 'checkout', 'payment'], 800, copies, '', 100, cache)
  assert.equal(run({}).weak, 'payment')
  assert.equal(run({ payment: 2 }).weak, 'checkout')
  assert.equal(run({ payment: 2 }, 50).weak, 'payment')
  assert.equal(run({ payment: 3 }, 50).weak, '')
})
test('a stale voter cannot win after missing a committed entry', () => {
  const s = transition(transition(transition(start, 'elect', 0), 'toggle', 1), 'append', 0)
  const lost = transition(s, 'toggle', 0)
  const stale = transition(transition(lost, 'toggle', 1), 'elect', 1)
  assert.equal(stale.leader, -1)
  assert.equal(transition(stale, 'elect', 3).leader, 3)
})
test('transient provider errors retry once, never after streaming or long Retry-After', async () => {
  let runs = 0
  const consume = async (stream: AsyncGenerator<string>) => {
    let out = ''
    for await (const token of stream) out += token
    return out
  }
  const signal = new AbortController().signal
  const whole = await consume(
    resilient(async function* () {
      if (++runs === 1) throw new Temporary()
      yield 'yes'
    }, signal),
  )
  assert.equal(whole, 'yes')
  await assert.rejects(
    consume(
      resilient(async function* () {
        runs++
        yield 'start'
        throw new Temporary()
      }, signal),
    ),
  )
  await assert.rejects(
    consume(
      resilient(async function* () {
        runs++
        throw new Temporary(12000)
      }, signal),
    ),
  )
  assert.equal(runs, 4)
})
test('bounded snapshots and scoped pairing payloads cannot forward code or questions', () => {
  const plan = restore(room, new URLSearchParams('lab=order&at=999&fail=x&rps=-60&units=5000'))
  assert.equal(plan?.saved?.index, 0)
  assert.equal(plan?.saved?.qty, 2)
  assert.deepEqual(viewSchema.parse({ mode: 'explore', node: 'web', question: 'secret' }), {
    mode: 'explore',
    node: 'web',
  })
  assert.equal(parsePull('https://other.test/repo/name/pull/1'), undefined)
  assert.equal(parsePull('https://github.com/test/a/pull/22/files')?.number, 22)
})
