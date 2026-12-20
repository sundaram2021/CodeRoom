import { getCache } from '@vercel/functions'
import { randomUUID } from 'node:crypto'
import { z } from 'zod/v4'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { viewSchema } from '../src/pair/view-schema.js'

const input = z.object({
  session: z.uuid().optional(),
  view: viewSchema.optional(),
  remove: z.boolean().optional(),
})
type RecordData = { expires: number; view: z.infer<typeof viewSchema> }
const local = new Map<string, RecordData>()
let count = 0,
  last = 0
async function body(req: IncomingMessage & { body?: unknown }) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 2048) throw Error()
  }
  return JSON.parse(raw)
}
export default async function pair(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json')
  const finish = (code: number, data: unknown = {}) => {
    res.statusCode = code
    res.end(JSON.stringify(data))
  }
  if (req.method !== 'POST') return finish(405)
  if (
    !req.headers['content-type']?.startsWith('application/json') ||
    req.headers['sec-fetch-site'] === 'cross-site'
  )
    return finish(403)
  if (Number(req.headers['content-length']) > 2048) return finish(413)
  const parsed = input.safeParse(await body(req).catch(() => undefined))
  if (!parsed.success) return finish(400)
  const { session, view, remove } = parsed.data
  if (!session && !view) return finish(400)
  const now = Date.now()
  if (now - last > 60000) {
    count = 0
    last = now
  }
  if (++count > 1500) return finish(429)
  const key = session || randomUUID()
  const cache = process.env.VERCEL === '1' ? getCache({ namespace: 'coderoom-pair-v1' }) : null
  try {
    if (!cache) for (const [id, item] of local) if (item.expires <= now) local.delete(id)
    const current = session
      ? ((cache ? await cache.get(key) : local.get(key)) as RecordData | undefined)
      : undefined
    if (session && (!current || current.expires <= now)) return finish(410)
    if (remove && session) {
      if (cache) await cache.delete(key)
      else local.delete(key)
      return finish(200)
    }
    const data = { expires: current?.expires ?? now + 900000, view: view ?? current!.view }
    if (view) {
      if (cache) await cache.set(key, data, { ttl: Math.max(1, Math.ceil((data.expires - now) / 1000)) })
      else {
        if (!session && local.size >= 500) return finish(429)
        local.set(key, data)
      }
    }
    finish(200, { session: key, ...data })
  } catch {
    finish(503)
  }
}
