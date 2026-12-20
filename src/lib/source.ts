import { githubRead } from './github-read'
import type { Room } from '../graph/types'
export async function readSource(room: Room, path: string, signal: AbortSignal) {
  const local = room.texts?.get(path)
  if (local !== undefined) return local
  if (room.local) throw Error('This file is outside the local sample.')
  const ref = path.split('/').map(encodeURIComponent).join('/')
  const resp = await githubRead(
    'https://raw.githubusercontent.com/' + room.repo + '/' + room.sha + '/' + ref,
    AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  )
  if (!resp.ok || Number(resp.headers.get('content-length')) > 1000000)
    throw Error('Open this file on GitHub for the full source.')
  const result = (await resp.text()).slice(0, 200000)
  signal.throwIfAborted()
  room.texts ??= new Map()
  if (room.texts.size < 240) room.texts.set(path, result)
  return result
}
