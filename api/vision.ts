import type { IncomingMessage, ServerResponse } from 'node:http'
import { direct, VisionError, type VisionConfig } from '../server/vision/director.js'
import { bodyLimit, readFrame } from '../server/vision/image.js'

// Best-effort, per warm function instance. No images, model output or client IDs enter logs.
const visitors = new Map<string, number>()
let reset = 0
let requests = 0
function cooldown(req: IncomingMessage) {
  const now = Date.now()
  if (now >= reset) {
    reset = now + 60000
    visitors.clear()
    requests = 0
  }
  const forwarded = req.headers['x-real-ip']
  const id = (process.env.VERCEL && typeof forwarded === 'string' && forwarded) || req.socket.remoteAddress || ''
  const total = visitors.get(id) ?? 0
  if (requests >= 48 || total >= 8) return Math.ceil((reset - now) / 1000)
  visitors.set(id, total + 1)
  requests++
  return 0
}

function originAllowed(req: IncomingMessage) {
  const site = req.headers['sec-fetch-site']
  if (site && site !== 'same-origin') return false
  const origin = req.headers.origin
  if (!origin) return true
  try {
    return new URL(origin).host === req.headers.host
  } catch {
    return false
  }
}

export async function vision(req: IncomingMessage, res: ServerResponse, config: VisionConfig) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  const fail = (status: number, error: string, after = 0) => {
    if (after) res.setHeader('Retry-After', String(after))
    res.statusCode = status
    res.end(JSON.stringify({ error }))
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return fail(405, 'Use POST.')
  }
  if (!originAllowed(req)) return fail(403, 'Use the camera app to send a frame.')
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? ''))
    return fail(415, 'Expected a JSON request.')
  if (Number(req.headers['content-length']) > bodyLimit) return fail(413, 'The frame is too large.')
  if (!config.NEBIUS_OPENUI_API_KEY) return fail(503, 'Vision is unavailable on this deployment.')
  const cancel = new AbortController()
  res.once('close', () => cancel.abort())
  const frame = await readFrame(req).catch(() => undefined)
  if (cancel.signal.aborted) return
  if (!frame) return fail(400, 'Send one small JPEG with consent.')
  const after = cooldown(req)
  if (after) return fail(429, 'Please wait before requesting more looks.', after)
  try {
    const result = await direct(config, frame, cancel.signal)
    if (!cancel.signal.aborted) res.end(JSON.stringify(result))
  } catch (error) {
    if (cancel.signal.aborted) return
    if (error instanceof VisionError && error.status === 429)
      return fail(429, 'Vision is busy. Try again later.', Math.ceil(error.retryAfter / 1000) || 15)
    if (error instanceof Error && error.name === 'TimeoutError')
      return fail(504, 'Vision timed out. Please try again.')
    fail(502, 'No usable camera settings came back. Try another frame.')
  }
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return vision(req, res, {
    NEBIUS_OPENUI_API_KEY: process.env.NEBIUS_OPENUI_API_KEY,
    NEBIUS_VISION_MODEL: process.env.NEBIUS_VISION_MODEL,
  })
}
