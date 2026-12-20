import { CameraMenu } from '../components/camera-menu'
import { useEffect, useState } from 'react'
import { Maximize2, Minimize2, Plus, Minus, RotateCcw, View, Volume2, VolumeX } from 'lucide-react'
import { useLab } from './use-lab'
import { World } from '../components/world'
import { orderSteps } from './execution'
import { chime } from './sound'

export function Stage() {
  const l = useLab(),
    { g, scene, index, seek, visual, ids, selected, p } = l
  const [theater, cinema] = useState(false)
  const [sound, mute] = useState(false)
  useEffect(() => {
    if (sound) chime(index, l.fault === l.id)
  }, [index, sound, l.fault])
  function choose(id: string) {
    const step = ids.indexOf(id)
    if (step >= 0 && step <= l.end) seek(step)
  }
  const game = {
    ...g,
    room: scene,
    visual,
    choose,
    path: ids,
    selected: l.id,
    step: index,
    mode: 'trace' as const,
    follow: l.follow,
    labels: true,
    lens: [false, g.lens[1]] as typeof g.lens,
  }
  const msg = l.order ? orderSteps[index][0] : selected.name
  return (
    <main className={'stage' + (theater ? ' theater' : '')}>
      <World g={game} />
      <div className="slate">
        <span className="mono">
          {p.mode === 'review'
            ? l.r.branch
            : l.order
              ? 'PlaceOrder · Go'
              : l.raft
                ? 'Term ' + l.cluster.term
                : l.flow
                  ? 'Traffic model'
                  : 'Source map'}
        </span>
        <h2>{msg}</h2>
      </div>
      <CameraMenu>
        <button aria-label="Camera in" onClick={() => g.control('in')}>
          <Plus size={16} />
        </button>
        <button aria-label="Camera out" onClick={() => g.control('out')}>
          <Minus size={16} />
        </button>
        <button
          aria-label="Reset stage"
          onClick={() => {
            l.track(false)
            g.control('reset')
          }}
        >
          <RotateCcw size={16} />
        </button>
        <button aria-label="Bird’s-eye view" onClick={() => g.control('overhead')}>
          <View size={16} />
        </button>
        <button aria-label="Sound effects" aria-pressed={sound} onClick={() => mute(!sound)}>
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </CameraMenu>
      <button
        className="glass cinema-trigger"
        title="Cinema mode"
        aria-label="Cinema mode"
        aria-pressed={theater}
        onClick={() => cinema(!theater)}
      >
        {theater ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
      <div className={'ticker' + (l.result.failed ? ' warning' : '')}>
        <i />
        {l.raft
          ? l.cluster.message
          : l.flow
            ? l.traffic.handled.toLocaleString() +
              ' served · ' +
              l.traffic.waiting +
              ' queued · ' +
              l.traffic.dropped +
              ' dropped'
            : p.mode === 'impact'
              ? l.fault
                ? ids.length - 1 + ' possible upstream callers'
                : 'Restored'
              : l.order && !l.result.failed && index !== l.end
                ? orderSteps[index][1]
                : p.mode === 'review'
                  ? l.r.sha.slice(0, 8)
                  : l.result.message}
      </div>
    </main>
  )
}
