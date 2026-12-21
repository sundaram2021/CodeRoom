import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { vision } from '../api/vision'
import { direct, VisionError } from '../server/vision/director'
import { frame } from '../server/vision/image'
import { validateProgram } from '../server/vision/program'
import { testFrame } from '../scripts/vision-fixture'

const program =
  'root = Director("Blue on the right", "Move closer.", [a, b])\na = Look("Clear", "natural", 48, 64, 45)\nb = Look("Ice", "points", 62, 42, 25)'
const payload = { consent: true, image: testFrame }
const config = { NEBIUS_OPENUI_API_KEY: 'example-nebius-key' }
const result = (content: string) => Response.json({ choices: [{ finish_reason: 'stop', message: { content } }] })

test('only validated OpenUI camera components survive, in declared order', () => {
  assert.equal(validateProgram(program), program)
  const output = validateProgram(program.replace('[a, b]', '[b, a]'))
  assert.ok(output?.includes('a = Look("Ice"'))
  for (const bad of [
    program.replace('64', '101'),
    program.replace('45', '-1'),
    program.replace('points', 'unknown'),
    program.replace('48', '$value'),
    program.replace('Blue', '<iframe>'),
    program.replace('[a, b]', '[a, a]'),
    program.replace('Clear', 'https://example.org'),
    program + '\nc = Action("record")',
    program.replace('a = Look', 'a = Query'),
    program.replace('Blue', 'Blue\\u000a'),
  ])
    assert.equal(validateProgram(bad), undefined)
})

test('one consented small JPEG only, with metadata removed', () => {
  const data = Buffer.from(testFrame.split(',')[1], 'base64')
  const encode = (data: Buffer) => 'data:image/jpeg;base64,' + data.toString('base64')
  assert.equal(frame(payload), testFrame)
  const metadata = Buffer.from([255, 225, 0, 6, 69, 120, 105, 102])
  const tagged = encode(Buffer.concat([data.subarray(0, 2), metadata, data.subarray(2)]))
  assert.equal(frame({ ...payload, image: tagged }), testFrame)
  const start = data.indexOf(Buffer.from([255, 192]))
  data.writeUInt16BE(1600, start + 5)
  assert.equal(frame({ ...payload, image: encode(data) }), undefined)
  assert.equal(frame({ ...payload, image: testFrame.slice(0, -4) }), undefined)
  assert.equal(frame({ ...payload, consent: false }), undefined)
  assert.equal(frame({ ...payload, instructions: 'do something else' }), undefined)
  assert.equal(frame({ ...payload, image: 'https://example.org' }), undefined)
})

test('provider retries one malformed response, without sending video or other instructions', async t => {
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
    calls.push(String(options.body))
    return result(calls.length === 1 ? 'malformed' : program)
  })
  const output = await direct(config, testFrame, new AbortController().signal)
  assert.equal(output.program, program)
  assert.equal(calls.length, 2)
  const { messages } = JSON.parse(calls[0])
  assert.equal(messages[1].content[1].image_url.url, testFrame)
  assert.equal(messages[1].content.length, 2)
  assert.equal(calls[0].includes(config.NEBIUS_OPENUI_API_KEY), false)
})

test('no retries after cancellation, rejected credentials or long provider cooldown', async t => {
  let calls = 0
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: ++calls === 1 ? 401 : 429, headers: { 'retry-after': '30' } }),
  )
  await assert.rejects(direct(config, testFrame, AbortSignal.abort()), { name: 'AbortError' })
  for (const status of [401, 429])
    await assert.rejects(
      direct(config, testFrame, new AbortController().signal),
      err => err instanceof VisionError && err.status === status,
    )
  assert.equal(calls, 2)
})

test('HTTP vision gate enforces origin, rate limits, non-cacheable responses and opaque errors', async t => {
  const send = globalThis.fetch
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    if (calls === 2) return new Response(config.NEBIUS_OPENUI_API_KEY, { status: 403 })
    return result(program)
  })
  const server = createServer((req, res) => void vision(req, res, config))
  t.after(() => {
    server.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const post = (headers = {}, body = JSON.stringify(payload)) =>
    send('http://127.0.0.1:' + address.port, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body,
    })
  assert.equal((await post({ origin: 'https://example.org' })).status, 403)
  assert.equal((await post({}, 'bad json')).status, 400)
  assert.equal((await post({}, 'x'.repeat(470001))).status, 413)
  assert.equal(calls, 0)
  const response = await post()
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal((await response.json()).program, program)
  const rejected = await post()
  assert.equal(rejected.status, 502)
  assert.ok(!(await rejected.text()).includes(config.NEBIUS_OPENUI_API_KEY))
  for (let i = 0; i < 6; i++) assert.equal((await post()).status, 200)
  const limited = await post()
  assert.equal(limited.status, 429)
  assert.ok(Number(limited.headers.get('retry-after')) > 0)
  assert.equal(calls, 8)
})
