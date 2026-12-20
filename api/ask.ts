import type { IncomingMessage, ServerResponse } from 'node:http'
import { generate, request, type Config } from '../server/nebius.js'

let windowStart = 0,
  count = 0
async function read(req: IncomingMessage & { body?: unknown }) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let text = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    text += chunk
    if (text.length > 24000) throw Error()
  }
  return JSON.parse(text)
}
export async function ask(req: IncomingMessage, res: ServerResponse, config: Config) {
  const stop = (code: number) => {
    res.statusCode = code
    res.end()
  }
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return stop(405)
  if (!config.NEBIUS_OPENUI_API_KEY) return stop(204)
  if (!req.headers['content-type']?.startsWith('application/json')) return stop(415)
  if (req.headers['sec-fetch-site'] === 'cross-site') return stop(403)
  if (Number(req.headers['content-length']) > 24000) return stop(413)
  const input = request.safeParse(await read(req).catch(() => null))
  if (!input.success) return stop(400)
  if (Date.now() - windowStart > 60000) {
    count = 0
    windowStart = Date.now()
  }
  if (++count > 24) return stop(429)
  const op = new AbortController()
  res.on('close', () => op.abort())
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  try {
    const signal = AbortSignal.any([op.signal, AbortSignal.timeout(50000)])
    for await (const text of generate(config, input.data, signal)) res.write(text)
    res.end()
  } catch (err) {
    if (op.signal.aborted) return
    const category =
      err instanceof Error && /^Nebius returned HTTP [0-9]{3}$/.test(err.message)
        ? err.message
        : err instanceof Error
          ? err.name
          : 'unavailable'
    console.warn('Generation failed', category, res.headersSent ? 'during stream' : 'before stream')
    if (!res.headersSent) res.statusCode = 502
    else if (!op.signal.aborted) res.write('\n!interrupted')
    res.end()
  }
}
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return ask(req, res, {
    NEBIUS_OPENUI_API_KEY: process.env.NEBIUS_OPENUI_API_KEY,
    NEBIUS_MODEL: process.env.NEBIUS_MODEL,
  })
}
