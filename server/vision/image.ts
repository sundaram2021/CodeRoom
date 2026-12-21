import type { IncomingMessage } from 'node:http'

export const bodyLimit = 470000
const prefix = 'data:image/jpeg;base64,'

// Accept only a bounded JPEG from a canvas. Strip metadata and comments before forwarding.
export function frame(value: unknown) {
  if (!value || typeof value !== 'object' || !('consent' in value) || value.consent !== true) return
  if (!('image' in value) || Object.keys(value).length !== 2) return
  const image = value.image
  if (typeof image !== 'string' || image.length > bodyLimit || !image.startsWith(prefix)) return
  const base64 = image.slice(prefix.length)
  const data = Buffer.from(base64, 'base64')
  if (data.length < 128 || data.length > 350000 || data.toString('base64') !== base64) return
  if (data.readUInt16BE(0) !== 0xffd8 || data.readUInt16BE(data.length - 2) !== 0xffd9) return
  const parts = [data.subarray(0, 2)]
  let sized = false
  for (let at = 2, count = 0; at + 4 < data.length && count < 128; count++) {
    if (data[at] !== 0xff) return
    const tag = data[at + 1]
    const size = data.readUInt16BE(at + 2)
    const next = at + 2 + size
    if (size < 2 || next >= data.length - 2) return
    if (tag === 0xc0 || tag === 0xc2) {
      if (size < 11 || sized || data[at + 4] !== 8) return
      const h = data.readUInt16BE(at + 5)
      const w = data.readUInt16BE(at + 7)
      if (Math.min(w, h) < 16 || Math.max(w, h) > 1024) return
      sized = true
    } else if (tag === 0xda) {
      if (!sized || size < 8) return
      parts.push(data.subarray(at))
      return prefix + Buffer.concat(parts).toString('base64')
    } else if (tag === 0xfe || (tag >= 0xe1 && tag <= 0xef)) {
      at = next
      continue
    } else if (![0xc4, 0xdb, 0xdd, 0xe0].includes(tag)) return
    parts.push(data.subarray(at, next))
    at = next
  }
}

export async function readFrame(req: IncomingMessage & { body?: unknown }) {
  const body = req.body
  if (body !== undefined && typeof body !== 'string' && !Buffer.isBuffer(body)) return frame(body)
  let source = body?.toString() ?? ''
  if (body === undefined) {
    req.setEncoding('utf8')
    for await (const chunk of req) {
      source += chunk
      if (source.length > bodyLimit) return
    }
  }
  return source.length <= bodyLimit ? frame(JSON.parse(source)) : undefined
}
