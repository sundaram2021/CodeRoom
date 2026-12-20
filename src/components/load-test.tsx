import { Minus, Plus, RotateCcw } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { IconButton } from './icon-button'

export function Rate({ value, set }: { value: number; set: (rate: number) => void }) {
  return (
    <label className="rate">
      <span>
        Request rate <b>{value} /s</b>
      </span>
      <input
        aria-label="Request rate"
        type="range"
        min={50}
        max={3000}
        step={50}
        value={value}
        onChange={e => set(e.target.valueAsNumber)}
      />
    </label>
  )
}
export function LoadTest({ g }: { g: Game }) {
  const { estimate, rate, setRate, scale, reset } = g.load
  return (
    <section>
      <div className="bar">
        <h4>Load test</h4>
        <IconButton size={14} label="Reset load" icon={RotateCcw} onClick={reset} />
      </div>
      <Rate value={rate} set={setRate} />
      <div className="throughput">
        <b>{estimate.served}/s served</b>
        <span className={estimate.dropped ? 'down' : ''}>{estimate.dropped}/s dropped</span>
      </div>
      {estimate.stages.map(({ node, capacity, replicas, base, received }) => (
        <div key={node.id} className="scale">
          <div className="bar">
            <span className="elide">{node.name}</span>
            <IconButton
              size={13}
              label={'Scale down ' + node.name}
              icon={Minus}
              disabled={replicas <= 1}
              onClick={() => scale(node.id, replicas - 1)}
            />
            <b>{replicas}×</b>
            <IconButton
              size={13}
              label={'Scale up ' + node.name}
              icon={Plus}
              disabled={replicas >= 8}
              onClick={() => scale(node.id, replicas + 1)}
            />
          </div>
          <div className="capacity">
            <div
              className={received > capacity ? 'excess' : ''}
              style={{ width: Math.min(100, (100 * received) / capacity) + '%' }}
            />
          </div>
          <span className="mono">
            {received} in · {capacity}/s capacity
          </span>
          <small>{base}/s per replica</small>
        </div>
      ))}
      <small>
        Illustrative rates. Each stage forwards one request per success and drops overflow. No queues or retries.
      </small>
    </section>
  )
}
