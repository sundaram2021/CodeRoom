import {
  Aperture,
  X,
  SwitchCamera,
  Settings2,
  Mic,
  MicOff,
  Sparkles,
  Layers3,
  Scan,
  Camera,
  Video,
  SlidersHorizontal,
  LoaderCircle,
} from 'lucide-react'
import { lenses } from './lenses'
import { Panel } from './panel'
import type { Studio } from './use-studio'

const clock = (t: number) => [Math.floor(t / 60), t % 60].map(n => String(n).padStart(2, '0')).join(':')
function Header({ s }: { s: Studio }) {
  const { camera: c, busy, recorder: r } = s
  return (
    <header className="camera-header">
      <button className="round" aria-label="Close camera" disabled={busy} onClick={c.close}>
        <X />
      </button>
      <div className="live-status">
        {busy ? (
          <span className="rec">
            <i />
            {r.status === 'recording'
              ? 'REC ' + clock(r.seconds)
              : r.status === 'starting'
                ? 'Starting'
                : 'Saving'}
          </span>
        ) : s.ready ? (
          <span>
            <i />
            {s.surface.slow ? 'SYNCING' : '3D LIVE'}
          </span>
        ) : (
          <span>CAMERA ON</span>
        )}
        {s.ready && <b>{lenses[s.settings.style]}</b>}
      </div>
      <div className="utilities">
        {s.movie && (
          <button
            className="round"
            aria-label="Microphone"
            aria-pressed={s.mic}
            onClick={() => s.audio(!s.mic)}
            disabled={busy}
          >
            {s.mic ? <Mic /> : <MicOff />}
          </button>
        )}
        {(c.devices.length > 1 || matchMedia('(pointer:coarse)').matches) && (
          <button className="round" aria-label="Switch camera" disabled={busy} onClick={c.switchCamera}>
            <SwitchCamera />
          </button>
        )}
        <button className="round" aria-label="Camera settings" onClick={() => s.open('setup')}>
          <Settings2 />
        </button>
      </div>
    </header>
  )
}
function Dock({ s }: { s: Studio }) {
  const { recorder: r, busy, movie } = s
  const label = busy ? 'Stop recording' : movie ? 'Record video' : 'Take photo'
  return (
    <div className="camera-dock">
      {r.error && (
        <div className="notice" role="alert">
          {r.error} <button onClick={r.clear}>Dismiss</button>
        </div>
      )}
      {s.surface.slow && (
        <span className="mini-info" role="status">
          Depth is catching up
        </span>
      )}
      {s.tracking && <span className="mini-info">{s.gestures.status}</span>}
      <div className="mode">
        <button disabled={busy} aria-pressed={!movie} onClick={() => s.mode(false)}>
          <Camera />
          Photo
        </button>
        {r.supported && (
          <button disabled={busy} aria-pressed={movie} onClick={() => s.mode(true)}>
            <Video />
            Video
          </button>
        )}
      </div>
      <div className="tools">
        <button onClick={() => s.open('lenses')}>
          <Layers3 />
          Lenses
        </button>
        <button onClick={() => s.open('tune')}>
          <SlidersHorizontal />
          Adjust
        </button>
        <button
          className={'shutter ' + (movie ? 'movie ' : '') + (busy ? 'busy' : '')}
          aria-label={label}
          disabled={r.status === 'saving'}
          onClick={s.shoot}
        >
          <i />
        </button>
        <button aria-label="Depth view" aria-pressed={s.scan} onClick={() => s.inspect(!s.scan)}>
          <Scan />
          Depth
        </button>
        <button aria-label="AI director" onClick={() => s.open('director')}>
          <Sparkles />
          Director
        </button>
      </div>
    </div>
  )
}
export function Viewfinder({ s }: { s: Studio }) {
  const { surface, ready } = s
  return (
    <main className="finder" data-depth={surface.depth}>
      <canvas className="live-view" ref={s.canvas} aria-label="3D camera view" />
      <canvas className="tracking-view" ref={s.gestures.canvas} hidden={!s.tracking} />
      {ready && s.grid && <div className="thirds" />}
      {ready && s.scan && (
        <div className="scan-line">
          <span>3D MESH</span>
        </div>
      )}
      <Header s={s} />
      {ready ? (
        <Dock s={s} />
      ) : (
        <div className="boot" role="status">
          {surface.reason ? (
            <>
              <Aperture />
              <h2>3D unavailable</h2>
              <p>{surface.reason}</p>
              <button className="action" onClick={surface.retry}>
                Retry depth
              </button>
            </>
          ) : (
            <>
              <LoaderCircle className="spin" />
              <h2>Building your 3D view</h2>
              <p>Keep the camera steady. Your first session downloads a depth model to your device.</p>
              <small>{surface.phase}</small>
            </>
          )}
        </div>
      )}
      <Panel s={s} />
    </main>
  )
}
