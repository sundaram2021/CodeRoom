import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { ask } from '../api/ask'

test('server validates input, keeps the token private and reassembles streamed content', async t => {
  const key = 'test-only-sentinel'
  const server = createServer((req, res) => void ask(req, res, { NEBIUS_OPENUI_API_KEY: key }))
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
  })
  const port = (server.address() as AddressInfo).port
  const send = (body: object) =>
    new Promise<[number, string]>((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          path: '/api/ask',
          port,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        res => {
          let value = ''
          res.on('data', chunk => (value += chunk))
          res.on('end', () => resolve([res.statusCode!, value]))
        },
      )
      req.on('error', reject)
      req.end(JSON.stringify(body))
    })
  const text = 'root = Board("Cart", "Read the source", [a])\na = Inspect("cart")'
  let empty = false
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.tokenfactory.nebius.com/v1/chat/completions')
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer ' + key)
    assert.ok(!String(init.body).includes('sensitive raw file'))
    if (empty) return new Response('data: {"choices":[{"delta":{"content":""}}]}\n\ndata: [DONE]\n')
    const data = 'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\r\n\r\ndata: [DONE]\n'
    return new Response(
      new ReadableStream({
        start(ctrl) {
          for (const c of [data.slice(0, 25), data.slice(25)]) ctrl.enqueue(new TextEncoder().encode(c))
          ctrl.close()
        },
      }),
    )
  })
  assert.deepEqual(await send({}), [400, ''])
  const data = {
    question: 'Inspect Cart',
    selected: 'cart',
    edges: [],
    nodes: [
      {
        id: 'cart',
        name: 'Cart',
        kind: 'service',
        file: 'cart/main.go',
        language: 'Go',
        body: 'sensitive raw file',
      },
    ],
  }
  assert.deepEqual(await send(data), [200, text])
  empty = true
  assert.deepEqual(await send(data), [502, ''])
})
