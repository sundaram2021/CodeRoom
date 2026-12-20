import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { Room } from '../graph/types'
import { source } from '../graph/paths'
import { IconButton } from './icon-button'
export type Location = { path: string; line?: number }
export function CodeView({ room, spot, close }: { room: Room; spot: Location; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [content, set] = useState('')
  const [error, notify] = useState('')
  const { path, line } = spot
  const url = source(room, path, line)
  useEffect(() => {
    dialog.current?.showModal()
    const ctrl = new AbortController()
    const read = async () => {
      const local = room.texts?.get(path)
      if (local) return local
      if (room.local) throw Error('This file is outside the local sample.')
      const ref = path.split('/').map(encodeURIComponent).join('/')
      const resp = await fetch('https://raw.githubusercontent.com/' + room.repo + '/' + room.sha + '/' + ref, {
        signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(10000)]),
      })
      if (!resp.ok || Number(resp.headers.get('content-length')) > 1000000)
        throw Error('Open this file on GitHub for the full source.')
      return (await resp.text()).slice(0, 200000)
    }
    read()
      .then(t => {
        if (!ctrl.signal.aborted) set(t || 'Empty file')
      })
      .catch(e => {
        if (!ctrl.signal.aborted) notify(e.message)
      })
    return () => ctrl.abort()
  }, [room, path])
  useEffect(() => {
    if (content) dialog.current?.querySelector('mark')?.scrollIntoView({ block: 'center' })
  }, [content])
  const lines = content.split('\n')
  const first = Math.max(0, (line ?? 1) - 101)
  const stop = first + (line ? 200 : 600)
  return (
    <dialog
      ref={dialog}
      className="code-view"
      onCancel={close}
      aria-label="Source preview"
      onClick={e => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modal">
        <div className="bar">
          <strong className="elide" title={path}>
            {path}
          </strong>
          <IconButton label="Close source" icon={X} onClick={close} />
        </div>
        {content ? (
          <pre>
            {lines.slice(first, stop).map((value, i) => {
              const n = first + i + 1
              const Row = line === n ? 'mark' : 'span'
              return (
                <Row key={n}>
                  <em>{n}</em>
                  {value.slice(0, 500)}
                </Row>
              )
            })}
          </pre>
        ) : (
          <p>{error || 'Reading source…'}</p>
        )}
        <div className="bar">
          <small>Source preview · {room.local ? 'local' : room.sha.slice(0, 8)}</small>
          {url && (
            <a href={url} target="_blank" rel="noreferrer">
              Open on GitHub
              <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
    </dialog>
  )
}
