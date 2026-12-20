import { useLab } from './use-lab'
import { ArrowRight, Minus, Plus, ShoppingBag, RotateCcw } from 'lucide-react'
import { impact } from '../graph/paths'
import { useState } from 'react'
export function Basket() {
  const { qty, quantity, result, index } = useLab()
  return (
    <section className="instrument">
      <div className="bar">
        <ShoppingBag size={21} />
        <strong>Field bag</strong>
        <button disabled={qty <= 1} aria-label="Remove item" onClick={() => quantity(qty - 1)}>
          <Minus size={16} />
        </button>
        {qty}
        <button disabled={qty >= 9} aria-label="Add item" onClick={() => quantity(qty + 1)}>
          <Plus size={16} />
        </button>
      </div>
      <div className="bar receipt">
        <small>Demo total</small>
        <strong>$ {qty * 32}.00</strong>
      </div>
      <div className="bar">
        <span>Payment</span>
        <b>
          {result.refund
            ? 'Reversed'
            : result.charged
              ? 'Charged'
              : index === 2 && result.failed
                ? 'Rejected'
                : 'Pending'}
        </b>
      </div>
      <div className="bar">
        <span>Shipping</span>
        <b className={result.stop && result.point === 3 && index === 3 ? 'bad' : ''}>
          {index < 3 ? 'Pending' : result.stop && result.point === 3 ? 'Failed' : 'Dispatched'}
        </b>
      </div>
      <div className="bar">
        <span>Cart</span>
        <b>{index < 4 || (result.point === 4 && result.failed && !result.retried) ? 'Full' : 'Cleared'}</b>
      </div>
    </section>
  )
}
export function Faults() {
  const l = useLab()
  const outage = l.p.mode === 'impact'
  const nodes = outage ? l.scene.nodes.slice(0, 1) : l.scene.nodes.slice(l.order ? 2 : 0)
  return (
    <section className="instrument">
      <div className="bar">
        <h4>Inject failure</h4>
        <button className="link" disabled={!l.fault} onClick={() => l.fail('')}>
          <RotateCcw size={12} />
          Restore
        </button>
      </div>
      <div className="toggles">
        {nodes.map(n => (
          <button
            key={n.id}
            title={n.name}
            aria-pressed={l.fault === n.id}
            onClick={() => l.fail(l.fault === n.id ? '' : n.id)}
          >
            <i />
            {n.name}
          </button>
        ))}
      </div>
      {l.order && l.fault && (
        <>
          <label>
            Recovery
            <select
              value={l.recovery}
              onChange={e => {
                l.recover(e.target.value)
                l.seek(0)
              }}
            >
              <option value="none">As written</option>
              {l.fault === 'shipping' && <option value="refund">Simulate refund</option>}
              <option value="retry">Retry succeeds</option>
            </select>
          </label>
          <small>
            {l.recovery !== 'none'
              ? 'Hypothetical change only.'
              : l.fault === 'shipping'
                ? 'Check whether the charge is reversed after a shipping error.'
                : 'Run the order to observe this branch.'}
          </small>
        </>
      )}
      {outage && (
        <button className="secondary wide" onClick={() => l.g.simulate([l.ids[0]])}>
          Simulate outage
        </button>
      )}
    </section>
  )
}
export function Capacity() {
  const l = useLab(),
    { traffic: t } = l
  const [baseline, save] = useState<number>()
  const sliders = [
    ['Requests per second', l.rate, 100000, l.setRate],
    ['Buffer per stage', l.buffer, 2000, l.queue],
    ['Cache hits at step 2 (%)', l.cache, 100, l.hit],
  ] as const
  return (
    <section className="instrument">
      <div className="bar">
        <h4>One-second burst</h4>
        <button className="link" onClick={() => save(t.handled)}>
          Pin result
        </button>
      </div>
      {sliders.map(([label, value, max, set]) => (
        <label key={label}>
          {label}
          <b>{value}</b>
          <input
            aria-label={label}
            type="range"
            min={max === 100000 ? 1 : 0}
            max={max}
            value={value}
            onChange={e => set(+e.target.value)}
          />
        </label>
      ))}
      {t.stages.map(({ node, capacity, served, queue }, i) => {
        const count = l.copies[node.id] ?? 1
        const set = (n: number) => l.scale({ ...l.copies, [node.id]: n })
        return (
          <div key={node.id}>
            <div className="bar">
              <button className="link elide" onClick={() => l.seek(i)}>
                {node.name}
              </button>
              <button aria-label={'Decrease ' + node.name} disabled={count === 1} onClick={() => set(count - 1)}>
                −
              </button>
              {count}×
              <button aria-label={'Increase ' + node.name} disabled={count === 500} onClick={() => set(count + 1)}>
                +
              </button>
            </div>
            <meter min="0" max={capacity || 1} value={served} />
            <small>
              {served} / {capacity} served · {queue} queued
            </small>
          </div>
        )
      })}
      <div className="bar">
        Modelled service + wait <b>{t.handled ? t.time + ' ms' : '—'}</b>
      </div>
      {baseline !== undefined && <small>{t.handled - baseline} served vs pinned second</small>}
      <small>Illustrative capacity. Cache hits skip step 2. The buffer holds overflow for the next second.</small>
    </section>
  )
}
export function Callers() {
  const { r, fault, g } = useLab()
  const ids = fault ? impact(r, [fault]).slice(1) : []
  return (
    <section className="instrument">
      <h4>{ids.length} callers at risk</h4>
      {ids.map(id => (
        <button key={id} className="row" onClick={() => g.inspect(id)}>
          {r.nodes.find(n => n.id === id)?.name}
          <ArrowRight size={13} />
        </button>
      ))}
      <small>Potential reachability in the sampled graph. Runtime behavior can differ.</small>
    </section>
  )
}
