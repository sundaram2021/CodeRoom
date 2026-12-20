import { supports } from '../studio/blueprint'
import { Play, GitPullRequest } from 'lucide-react'
import { DiveButton } from './dive'
import { Launch } from './missions'
import { describe } from '../graph/layers'
import { Evidence } from './evidence'
import { useState } from 'react'
import {
  Search,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  Target,
  GitBranch,
  ArrowLeft,
  FlaskConical,
  FileCode2,
} from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { kinds, type Part } from '../graph/types'
import { incoming, outgoing, source, longest } from '../graph/paths'
import { SymbolIcon } from './symbol'
import { IconButton } from './icon-button'
const names = { client: 'Frontend', service: 'Services', data: 'Data stores', external: 'External' }
export function Explorer({ g }: { g: Game }) {
  const [search, setSearch] = useState('')
  const [closed, setClosed] = useState<string[]>([])
  const { room } = g
  const filtered = room.nodes.filter(n =>
    [n.name, n.language, ...n.files].join(' ').toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <>
      {!room.layer && !search && <Launch g={g} />}
      {!search && (
        <div className="quick">
          {g.room.review ? (
            <button onClick={() => g.query('Review this pull request')}>
              <GitPullRequest size={14} />
              Review changes
            </button>
          ) : (
            !g.room.layer && (
              <button
                onClick={() =>
                  g.query(
                    g.sample
                      ? 'Run the checkout lab and explain PlaceOrder'
                      : supports(room).raft
                        ? 'Teach me Raft consensus'
                        : 'Show a traffic experiment on the busiest path',
                  )
                }
              >
                <Play size={14} />
                {g.sample ? 'Run checkout lab' : supports(room).raft ? 'Play Raft lab' : 'Open traffic lab'}
              </button>
            )
          )}
        </div>
      )}
      <label className="filter">
        <Search size={15} />
        <input
          placeholder={room.layer ? 'Search ' + room.layer : 'Find a component'}
          value={search}
          id="filter"
          onChange={e => setSearch(e.target.value)}
          aria-label="Find a component"
        />
        <kbd>/</kbd>
      </label>
      {!filtered.length && <p>No matching components.</p>}
      {kinds.map(kind => {
        const nodes = filtered.filter(n => n.kind === kind)
        if (!nodes.length) return null
        const hidden = closed.includes(kind) && !search
        return (
          <section className="group" key={kind}>
            <button
              className="category"
              aria-expanded={!hidden}
              onClick={() => setClosed(hidden ? closed.filter(k => k !== kind) : [...closed, kind])}
            >
              {hidden ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
              {room.layer === 'symbols'
                ? 'Declarations'
                : room.layer === 'files'
                  ? 'Files · ' + names[kind]
                  : names[kind]}
              <span>{nodes.length}</span>
            </button>
            {!hidden &&
              nodes.map(n => (
                <button className="row node" key={n.id} title={n.file} onClick={() => g.inspect(n.id)}>
                  <SymbolIcon node={n} />
                  <span className="elide">{n.name}</span>
                  <span className="lang">
                    {n.line ? 'L' + n.line : n.count !== undefined ? n.count + ' symbols' : n.language}
                  </span>
                </button>
              ))}
          </section>
        )
      })}
    </>
  )
}
export function PartHeader({ node }: { node: Part }) {
  return (
    <h2>
      <SymbolIcon node={node} size={21} />
      <span>{node.name}</span>
    </h2>
  )
}
export function Inspector({ g, node: n }: { g: Game; node: Part }) {
  const { room } = g
  const path = longest(room, n.id)
  const back = () => g.select('')
  const files = [...new Set([n.file, ...n.files])]
  return (
    <>
      <div className="bar">
        <button className="link" onClick={back}>
          <ArrowLeft size={14} /> All {room.layer ?? 'components'}
        </button>
        <IconButton label="Focus in 3D" icon={Target} onClick={() => g.control('focus')} />
      </div>
      <PartHeader node={n} />
      <div className="mono">
        {n.language} · {room.layer === 'files' ? n.file : room.layer ? n.file.split('/').at(-1) : n.kind}
      </div>
      <p>{describe(room, n)}</p>
      <DiveButton g={g} node={n} />
      <div className="actions">
        {path.length > 1 && (
          <button onClick={() => g.trace(n.id, path.at(-1)!)}>
            <GitBranch size={15} />
            Trace
          </button>
        )}
        <button onClick={() => g.simulate([n.id])}>
          <FlaskConical size={15} />
          Fail node
        </button>
      </div>
      {[outgoing(room, n.id), incoming(room, n.id)].map((links, i) => (
        <section key={i}>
          <h4>
            {i ? 'Called by' : 'Depends on'} · {links.length}
          </h4>
          {links.map(e => {
            const other = room.nodes.find(o => o.id === (i ? e.from : e.to))!
            return (
              <div key={other.id} className="relation">
                <button onClick={() => g.inspect(other.id)} title={other.name}>
                  <SymbolIcon node={other} />
                  <span className="elide">{other.name}</span>
                </button>
                <Evidence g={g} edge={e} />
              </div>
            )
          })}
        </section>
      ))}
      {!room.layer && (
        <details>
          <summary>Source files · {files.length}</summary>
          {files.map(f => {
            const href = source(room, f)
            return (
              <div className="file" key={f}>
                <FileCode2 size={15} />
                <button onClick={() => g.peek({ path: f })}>{f}</button>
                {href && (
                  <a href={href} aria-label={'Open ' + f} target="_blank" rel="noreferrer">
                    <ArrowUpRight size={13} />
                  </a>
                )}
              </div>
            )
          })}
        </details>
      )}
    </>
  )
}
