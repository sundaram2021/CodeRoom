import { ArrowUpRight, Play, Pause, SkipBack, StepForward, StepBack, ScanLine } from 'lucide-react'
import { useLab } from './use-lab'
import { orderSteps } from './execution'
import { useRendererQuery } from '@openuidev/react-lang'

export function Transport() {
  const l = useLab()
  const { index, seek, end, running, run, p, ids, scene } = l
  if (l.raft) return <div className="console-line">{l.cluster.message}</div>
  return (
    <section className="transport">
      <div className="tracks">
        {ids.map((id, i) => (
          <button
            key={id}
            title={scene.nodes.find(n => n.id === id)?.name}
            className={(i <= index ? 'lit ' : '') + (id === l.fault ? 'failed ' : '')}
            aria-current={i === index ? 'step' : undefined}
            disabled={i > end}
            onClick={() => seek(i)}
          >
            <span>{String(i + 1).padStart(2, '0')}</span>
            <b className="elide">{l.order ? orderSteps[i][0] : scene.nodes.find(n => n.id === id)?.name}</b>
          </button>
        ))}
      </div>
      <div className="deck">
        <button aria-label="Rewind" onClick={() => seek(0)}>
          <SkipBack size={15} />
        </button>
        <button aria-label="Previous step" disabled={!index} onClick={() => seek(index - 1)}>
          <StepBack size={16} />
        </button>
        <button className="primary" onClick={run}>
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running
            ? 'Pause'
            : index === end
              ? 'Replay'
              : l.order && !index
                ? 'Place order'
                : p.mode === 'lesson'
                  ? 'Play tour'
                  : 'Play'}
        </button>
        <button aria-label="Next step" disabled={index >= end} onClick={() => seek(index + 1)}>
          <StepForward size={16} />
        </button>
        <input
          type="range"
          aria-label="Scrub timeline"
          min={0}
          max={end}
          value={index}
          onChange={e => seek(+e.target.value)}
        />
        <button aria-label="Playback speed" onClick={() => l.setSpeed(l.speed === 2 ? 0.5 : l.speed * 2)}>
          {l.speed}×
        </button>
        <button
          aria-label="Follow camera"
          aria-pressed={l.follow}
          onClick={() => {
            l.track(!l.follow)
            if (l.follow) l.g.control('fit')
          }}
        >
          <ScanLine size={17} />
        </button>
      </div>
    </section>
  )
}
export function SourceStrip({ label, snippet }: { label: string; snippet: string }) {
  const l = useLab(),
    { isLoading } = useRendererQuery()
  const expected = l.point.path.split('/').at(-1) + ':' + l.point.line
  return (
    <button
      className="source-strip"
      title={l.point.path}
      onClick={() => {
        l.play(false)
        l.read(true)
      }}
    >
      <span className="mono">
        <b>{expected}</b>
        <ArrowUpRight size={14} />
      </span>
      <code>{isLoading || expected !== label ? 'Reading source…' : snippet || 'Open source'}</code>
    </button>
  )
}
