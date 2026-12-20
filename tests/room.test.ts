import test from 'node:test'
import assert from 'node:assert/strict'
import { createParser } from '@openuidev/react-lang'
import { boutique as room } from '../src/data/boutique'
import { impact, route, longest, walk, source } from '../src/graph/paths'
import { localPlan, parsePlan } from '../src/ai/program'
import { library } from '../src/ai/library'
import { analyze } from '../src/graph/analyze'
import { fromGithub, parseRepo } from '../src/lib/import-room'

test('traces are directed and show a valid call at each hop', () => {
  assert.deepEqual(route(room, 'web', 'payment'), ['web', 'checkout', 'payment'])
  assert.deepEqual(route(room, 'redis', 'web'), [])
  for (const e of room.edges) {
    assert.ok(room.nodes.find(n => n.id === e.from)?.files.includes(e.path))
    assert.ok(source(room, e.path, e.line)?.endsWith('#L' + e.line))
  }
  assert.ok(longest(room).length >= 3)
})
test('simulated outage traverses callers, deduplicating multiple failures and cycles', () => {
  assert.deepEqual(new Set(impact(room, ['redis', 'cart'])), new Set(['redis', 'cart', 'checkout', 'web']))
  const cyclic = { ...room, edges: [...room.edges, { from: 'cart', to: 'web', path: '', proof: '' }] }
  assert.equal(walk(cyclic, 'cart').size, room.nodes.length)
})
test('all local panels parse as valid OpenUI Lang', () => {
  const parser = createParser(library.toJSONSchema(), library.root)
  for (const q of [
    'Compare Cart and Checkout',
    'What if Redis fails?',
    'Trace checkout',
    'Explain Frontend',
    'Overview',
  ]) {
    const text = localPlan(room, q, '')
    assert.equal(
      parsePlan(
        text,
        room.nodes.map(n => n.id),
        room.edges.map(e => [e.from, e.to]),
      ),
      text,
    )
    assert.deepEqual(parser.parse(text).meta.errors, [])
  }
})
test('untrusted components, invalid ids, missing routes and incomplete output cannot run', () => {
  const root = 'root = Board("Title", "Summary", [a])\na = '
  for (const widget of ['Query("x")', 'Inspect("invalid")', 'TracePath("b","a")', 'Outage("']) {
    assert.equal(parsePlan(root + widget, ['a', 'b'], [['a', 'b']]), '')
  }
})
test('repository parsing is limited to GitHub owner/repository', () => {
  assert.equal(parseRepo('https://github.com/foo/bar.git'), 'foo/bar')
  for (const bad of ['file:.', '../keys', 'https://example.org/foo/bar', 'a/..', 'a/b?url=foo'])
    assert.throws(() => parseRepo(bad))
})
test('local module and environment references include line evidence', () => {
  const files = [
    { path: 'src/web/index.ts', text: '// demo\nimport x from "../api/server.js"' },
    { path: 'src/api/server.ts', text: 'const url = process.env.REDIS_ADDR' },
    { path: 'src/redis/db.ts', text: 'export const a = 2' },
  ]
  const r = analyze(files, { repo: 'example', local: true, branch: '', sha: '' })
  assert.equal(r.edges.length, 2)
  assert.equal(r.edges.find(e => e.path.includes('web'))?.line, 2)
  assert.equal(source(r, 'file'), undefined)
  assert.throws(() => analyze([], { repo: 'a', branch: 'b', sha: 'c' }))
})
test('GitHub reads are pinned, non-code and generated files are skipped', async t => {
  const hash = 'abc123'
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url)
    if (url.endsWith('/r')) return Response.json({ default_branch: 'main' })
    if (url.endsWith('/main')) return Response.json({ sha: hash })
    if (url.includes('trees/'))
      return Response.json({
        tree: ['a.js', 'b.ts', 'logo.png', 'dist/b.ts'].map(path => ({ type: 'blob', path })),
      })
    return new Response('import "./b"')
  })
  const project = await fromGithub('owner/r', () => {}, new AbortController().signal)
  assert.equal(project.sha, hash)
  assert.equal(project.fileCount, 2)
  assert.equal(project.edges.length, 1)
  assert.ok(calls.slice(2).every(url => url.includes(hash)))
})

import { flowEstimate } from '../src/graph/load'
test('traffic: bottleneck moves after replicas are added', () => {
  const path = ['web', 'checkout', 'payment']
  const a = flowEstimate(room, path, 800, {})
  assert.equal(a.served, 300)
  assert.equal(a.weakest, 'payment')
  assert.equal(flowEstimate(room, path, 800, { payment: 2 }).weakest, 'checkout')
  assert.equal(flowEstimate(room, path, 800, { payment: 3, checkout: 2 }).dropped, 0)
})
test('Go files in a single package expose local calls and imported aliases', () => {
  const files = [
    {
      path: 'cmd/main.go',
      text: 'package main\nimport lib "example.com/project/src"\nfunc main(){ lib.Start() }',
    },
    { path: 'src/server.go', text: 'package src\nfunc Start(){ newCache() }' },
    { path: 'src/cache.go', text: 'package src\nfunc newCache(){}' },
  ]
  const r = analyze(files, { repo: 'owner/r', branch: 'main', sha: 'abc' })
  assert.equal(r.nodes.length, 3)
  assert.equal(r.edges.length, 2)
  assert.ok(r.edges.some(e => e.proof === 'Go symbol · Start'))
})
