import { useMemo, useState } from 'react'
import { changes } from '../lib/review'
import { useLab } from './use-lab'
import { GitPullRequest } from 'lucide-react'
export function Patch() {
  const l = useLab()
  const pr = l.g.room.review!
  const file = pr.files.find(f => f.filename === l.selected.file || f.previous_filename === l.selected.file)
  const [expanded, expand] = useState(false)
  return (
    <section className="instrument">
      <a href={pr.url} target="_blank" rel="noreferrer">
        <GitPullRequest size={14} />
        PR #{pr.number} · {pr.total} changed
      </a>
      <p>{pr.title}</p>
      <div className="toggles">
        {[pr.before, pr.after].map((room, i) => (
          <button
            key={i}
            disabled={!room.nodes.length}
            aria-pressed={l.rev === i}
            onClick={() => {
              const path = (i ? file?.filename : file?.previous_filename) || l.selected.file
              const index = room.nodes.findIndex(n => n.file === path)
              l.seek(Math.max(0, index))
              l.setRev(i)
            }}
          >
            {i ? 'After' : 'Before'} · {room.sha.slice(0, 7)}
          </button>
        ))}
      </div>
      <h4>Changed files</h4>
      <div className="changed">
        {pr.files.map(f => (
          <button
            className="bar"
            key={f.filename}
            aria-pressed={f === file}
            onClick={() => {
              const rev = f.status === 'removed' ? 0 : 1
              const target = rev ? pr.after : pr.before
              const i = target.nodes.findIndex(n => n.file === f.filename)
              if (i < 0) {
                window.open(pr.url + '/files', '_blank', 'noopener')
                return
              }
              l.seek(i)
              l.setRev(rev)
            }}
          >
            <span className="elide" title={f.filename}>
              {f.filename}
            </span>
            <b>+{f.additions}</b> −{f.deletions}
          </button>
        ))}
      </div>
      {file && (
        <>
          <button className="link" onClick={() => expand(!expanded)}>
            {expanded ? 'Collapse' : 'Expand'} diff
          </button>
          <pre className={'patch' + (expanded ? ' large' : '')}>
            {file.patch
              ? file.patch.split('\n').map((line, i) => (
                  <span key={i} className={line.startsWith('+') ? 'added' : line.startsWith('-') ? 'removed' : ''}>
                    {line + '\n'}
                  </span>
                ))
              : 'Patch unavailable. Open on GitHub.'}
          </pre>
        </>
      )}
      <small>
        Up to 24 files per side. {pr.partial ? 'Partial comparison. ' : ''}Unmapped files open in GitHub.
      </small>
    </section>
  )
}
export function Checklist() {
  const l = useLab()
  const pr = l.g.room.review!
  const delta = useMemo(() => changes(pr), [pr])
  const file = l.selected.file
  const [checks, set] = useState<string[]>([])
  const items = [
    'Exercise the changed path in ' + file.split('/').at(-1),
    'Test failure and recovery',
    ...delta.callers.slice(0, 5).map(f => 'Check caller ' + f),
  ]
  return (
    <section className="instrument">
      <h4>Dependency changes</h4>
      {delta.added.map(e => (
        <p className="added" key={e}>
          + {e}
        </p>
      ))}
      {delta.removed.map(e => (
        <p className="removed" key={e}>
          − {e}
        </p>
      ))}
      {!delta.added.length && !delta.removed.length && <small>No changed links detected in the sample.</small>}
      <h4>Review checklist</h4>
      {items.map(item => {
        const key = file + item
        return (
          <label key={key} className="check">
            <input
              type="checkbox"
              checked={checks.includes(key)}
              onChange={e => set(e.target.checked ? [...checks, key] : checks.filter(k => k !== key))}
            />
            {item}
          </label>
        )
      })}
    </section>
  )
}
