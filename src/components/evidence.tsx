import { ArrowUpRight } from 'lucide-react'
import type { Link } from '../graph/types'
import { source } from '../graph/paths'
import type { Game } from '../hooks/use-playground'
export function Evidence({ g, edge }: { g: Game; edge: Link }) {
  const href = source(g.room, edge.path, edge.line)
  const label = edge.path.split('/').at(-1) + ':' + edge.line
  return (
    <span className="proof" title={edge.path + ' · ' + edge.proof}>
      <button onClick={() => g.peek(edge)}>{label}</button>
      {href && (
        <a aria-label={'Open ' + label + ' on GitHub'} href={href} target="_blank" rel="noreferrer">
          <ArrowUpRight size={13} />
        </a>
      )}
    </span>
  )
}
