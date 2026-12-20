import { useMemo } from 'react'
import { Boxes, Code2, FileCode2, ArrowUpRight } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import type { Part } from '../graph/types'
import { codeFiles } from '../graph/layers'
import { outline } from '../graph/outline'
export function DiveButton({ g, node }: { g: Game; node: Part }) {
  const file = g.room.layer === 'files'
  const symbol = g.room.layer === 'symbols'
  const count = codeFiles(g.room, node).length
  const text = g.room.texts?.get(node.file)
  const symbols = useMemo(() => (file && text ? outline(text, node.file) : []), [text, file, node.file])
  const preview = () => g.peek({ path: node.file, line: node.line })
  const simple = symbol || !count || (file && text !== undefined && !symbols.length)
  const Icon = simple ? FileCode2 : file ? Code2 : Boxes
  const label = simple ? 'Read source' : file ? 'Map functions' : 'Enter component'
  return (
    <>
      <button
        className="primary dive"
        disabled={!!g.layers.pending}
        onClick={() => (simple ? preview() : g.layers.open(node.id))}
      >
        <Icon size={16} />
        {label}
        {!simple && <span>{file ? symbols.length || '→' : count + (count === 1 ? ' file' : ' files')}</span>}
      </button>
      {!simple && (
        <button className="link jump" title={node.file} onClick={preview}>
          <FileCode2 size={14} />
          <span className="elide">{node.file.split('/').at(-1)}</span>
          <ArrowUpRight size={14} />
        </button>
      )}
      {symbol && text && (
        <button className="fragment" onClick={preview}>
          <code>
            {text
              .split('\n')
              .slice(node.line! - 1, Math.min(node.end!, node.line! + 4))
              .join('\n')
              .slice(0, 350)}
          </code>
        </button>
      )}
    </>
  )
}
