import { parsePull, reviewRoom } from '../lib/review'
import { useEffect, useRef, useState } from 'react'
import { boutique } from '../data/boutique'
import { fromFolder, fromGithub } from '../lib/import-room'
import type { Room } from '../graph/types'
const initial = new URLSearchParams(location.search)
export function useImport() {
  const [room, setRoom] = useState(boutique)
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [params, setParams] = useState(initial.has('repo') ? new URLSearchParams() : initial)
  const [revision, bump] = useState(0)
  const active = useRef<AbortController | null>(null)
  function close() {
    active.current?.abort()
    setProgress('')
    setOpen(false)
    setError('')
  }
  function load(r: Room, init = false) {
    close()
    setRoom(r)
    bump(x => x + 1)
    setParams(init ? initial : new URLSearchParams())
    if (!init && location.protocol !== 'file:') history.replaceState(null, '', location.pathname)
  }
  async function run(input: string | File[], init = false) {
    close()
    setOpen(true)
    const op = new AbortController()
    active.current = op
    const update = (s: string) => {
      if (!op.signal.aborted) setProgress(s)
    }
    try {
      const pull = typeof input === 'string' && parsePull(input)
      const data = pull
        ? await reviewRoom(pull, update, op.signal)
        : typeof input === 'string'
          ? await fromGithub(input, update, op.signal, init ? (initial.get('rev') ?? undefined) : undefined)
          : await fromFolder(input, update, op.signal)
      if (!op.signal.aborted) load(data, init)
    } catch (e) {
      if (op.signal.aborted) return
      setProgress('')
      setError(e instanceof Error ? e.message : 'Could not import this project.')
    }
  }
  useEffect(() => {
    if (initial.get('repo')) void run(initial.get('repo')!, true)
    return () => active.current?.abort()
  }, [])
  return { room, params, revision, open, setOpen, progress, error, run, close, reset: () => load(boutique) }
}
export type Importer = ReturnType<typeof useImport>
