import { Pause, Play, SkipBack, SkipForward, Crosshair } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { IconButton } from './icon-button'
import { nameOf } from '../graph/missions'
export function TraceDock({ g }: { g: Game }) {
  const { step, path, room, playing, follow } = g
  if (path.length < 2) return null
  const node = room.nodes.find(n => n.id === path[step])
  if (!node) return null
  const edge = room.edges.find(e => e.from === node.id && e.to === path[step + 1])
  const seek = (i: number) => {
    g.play(false)
    g.seek(i)
  }
  return (
    <div className="trace-dock glass">
      <IconButton label="Previous step" icon={SkipBack} disabled={!step} onClick={() => seek(step - 1)} />
      <IconButton
        label={playing ? 'Pause playback' : 'Play route'}
        icon={playing ? Pause : Play}
        onClick={() => {
          if (step === path.length - 1) g.seek(0)
          g.play(!playing)
        }}
      />
      <IconButton
        label="Forward a step"
        icon={SkipForward}
        disabled={step === path.length - 1}
        onClick={() => seek(step + 1)}
      />
      <button
        className="route-proof"
        title="Read source"
        onClick={() => {
          g.play(false)
          g.peek(edge ?? { path: node.file, line: node.line })
        }}
      >
        <strong className="elide">
          {step + 1}/{path.length} · {node.name}
          {edge ? ' → ' + nameOf(room, edge.to) : ' · End'}
        </strong>
        <span className="mono elide">
          {(edge?.path ?? node.file).split('/').at(-1)}
          {edge ? ':' + edge.line + ' · ' + edge.proof : ' · Open source'}
        </span>
      </button>
      <IconButton
        label="Follow camera"
        icon={Crosshair}
        aria-pressed={follow}
        onClick={() => {
          if (follow) g.control('fit')
          g.setFollow(!follow)
        }}
      />
    </div>
  )
}
