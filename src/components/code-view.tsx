import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, X, ArrowDown, ArrowUp, Search } from 'lucide-react'
import type { Room } from '../graph/types'
import { outline } from '../graph/outline'
import { source } from '../graph/paths'
import { readSource } from '../lib/source'
import { IconButton } from './icon-button'

export type Location = { path: string; line?: number }
const tokens =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/.*$|#.*$|\b(?:if|else|break|let|const|var|return|new|for|class|type|interface|function|func|def|export|import|from|async|await|go|fn|public|static|package|private|struct|nil|true|false|null|throw|try|catch)\b|\b\w+(?=\())/g
function highlight(value: string) {
  return value
    .slice(0, 500)
    .split(tokens)
    .map((s, i) =>
      i % 2 ? (
        <span key={i} className={/^['"]/.test(s) ? 'literal' : /^(\/\/|#)/.test(s) ? 'comment' : 'keyword'}>
          {s}
        </span>
      ) : (
        s
      ),
    )
}
export function CodeView({ room, spot, close }: { room: Room; spot: Location; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [content, set] = useState('')
  const [error, notify] = useState('')
  const { path } = spot
  const [line, jump] = useState(spot.line)
  const [q, search] = useState('')
  const url = source(room, path, line)
  useEffect(() => {
    dialog.current?.showModal()
    const ctrl = new AbortController()
    readSource(room, path, ctrl.signal)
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
  }, [content, line])
  const symbols = useMemo(() => outline(content, path), [content, path])
  const lines = useMemo(() => content.split('\n'), [content])
  const matches = useMemo(
    () => (q ? lines.flatMap((l, i) => (l.toLowerCase().includes(q.toLowerCase()) ? [i + 1] : [])) : []),
    [q, lines],
  )
  const index = matches.indexOf(line ?? 0)
  const go = (d: number) => {
    if (matches.length) jump(matches[(Math.max(index, 0) + d + matches.length) % matches.length])
  }
  const first = Math.max(0, (line ?? 1) - 101)
  const stop = first + 220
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
          <>
            <div className="source-tools">
              {!!symbols.length && (
                <select
                  aria-label="Jump to declaration"
                  value={symbols.find(s => s.line === line)?.line ?? ''}
                  onChange={e => jump(Number(e.target.value))}
                >
                  <option disabled value="">
                    Jump to declaration
                  </option>
                  {symbols.map(s => (
                    <option key={s.line} value={s.line}>
                      {s.name} · L{s.line}
                    </option>
                  ))}
                </select>
              )}
              <label className="filter">
                <Search size={14} />
                <input
                  type="search"
                  placeholder="Find in file"
                  aria-label="Find in file"
                  value={q}
                  onChange={e => {
                    const value = e.target.value
                    search(value)
                    const i = lines.findIndex(l => l.toLowerCase().includes(value.toLowerCase()))
                    if (value && i !== -1) jump(i + 1)
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') go(e.shiftKey ? -1 : 1)
                  }}
                />
                {q && (
                  <span>
                    {index + 1}/{matches.length}
                  </span>
                )}
              </label>
              <IconButton
                label="Previous match"
                icon={ArrowUp}
                disabled={!matches.length}
                onClick={() => go(-1)}
              />
              <IconButton label="Next match" icon={ArrowDown} disabled={!matches.length} onClick={() => go(1)} />
            </div>
            <pre>
              {first > 0 && (
                <button className="link" onClick={() => jump(first)}>
                  ↑ Earlier lines
                </button>
              )}
              {lines.slice(first, stop).map((value, i) => {
                const n = first + i + 1
                const Row = line === n ? 'mark' : 'span'
                return (
                  <Row key={n}>
                    <em>{n}</em>
                    {highlight(value)}
                  </Row>
                )
              })}
              {stop < lines.length && (
                <button className="link" onClick={() => jump(stop + 1)}>
                  ↓ Later lines
                </button>
              )}
            </pre>
          </>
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
