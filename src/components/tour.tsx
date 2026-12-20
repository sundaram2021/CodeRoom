import { useEffect, useState } from 'react'
import { ChevronRight, Check, Gamepad2, FileCode2, ArrowRight, Route } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { readSource } from '../lib/source'
import { describe } from '../graph/layers'
import { nameOf } from '../graph/missions'
import { SymbolIcon } from './symbol'
import { DiveButton } from './dive'
import { Evidence } from './evidence'

export function TourPanel({ g }: { g: Game }) {
  const { room, path, step, seek, play, tour, start, end } = g
  const node = room.nodes.find(n => n.id === path[step])
  const edge = room.edges.find(e => e.from === path[step] && e.to === path[step + 1])
  const [snippet, preview] = useState('')
  useEffect(() => {
    const op = new AbortController()
    preview('')
    if (edge?.line)
      readSource(room, edge.path, op.signal)
        .then(text => {
          if (!op.signal.aborted) preview(text.split('\n')[edge.line! - 1]?.trim().slice(0, 300) ?? '')
        })
        .catch(() => {})
    return () => op.abort()
  }, [room, edge])
  if (!node)
    return (
      <button className="link" onClick={() => g.change('explore')}>
        Explore this map
      </button>
    )
  const note = tour?.[node.id]
  return (
    <div className="lesson">
      <div className="bar">
        <h4>
          Stop {step + 1} of {path.length}
        </h4>
        <button className="link" onClick={() => g.trace(start, end, false)}>
          Exit tour
        </button>
      </div>
      <div className="track">
        {path.map((id, i) => (
          <button
            key={id}
            onClick={() => {
              play(false)
              seek(i)
            }}
            aria-label={'Go to ' + nameOf(room, id)}
            className={i <= step ? 'lit' : ''}
          />
        ))}
      </div>
      <h2>
        <SymbolIcon node={node} size={21} />
        {node.name}
      </h2>
      <p>{note || describe(room, node)}</p>
      {edge && (
        <div className="widget">
          <div className="bar">
            <FileCode2 size={14} />
            <Evidence g={g} edge={edge} />
          </div>
          <button className="fragment" onClick={() => g.peek(edge)}>
            <code>{snippet || edge.proof}</code>
          </button>
          <div className="link">
            <ArrowRight size={14} />
            {nameOf(room, edge.to)}
          </div>
        </div>
      )}
      <DiveButton g={g} node={node} />
      <h4>Route</h4>
      {path.map((id, i) => (
        <button
          className={'row stop' + (i === step ? ' active' : '')}
          key={id}
          onClick={() => {
            play(false)
            seek(i)
          }}
        >
          {i < step ? <Check size={14} /> : <ChevronRight size={14} />}
          {nameOf(room, id)}
        </button>
      ))}
      <button className="secondary wide" onClick={() => g.begin({ type: 'route', a: start, b: end })}>
        <Gamepad2 size={16} />
        Try it yourself
      </button>
      <button className="wide link" onClick={() => g.trace(start, end, false)}>
        <Route size={15} />
        Open trace controls
      </button>
      {note && <small>Nebius generated this explanation. Verify it in the linked source.</small>}
    </div>
  )
}
