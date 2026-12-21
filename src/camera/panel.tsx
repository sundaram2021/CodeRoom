import { RefreshCcw } from 'lucide-react'
import { ControlsUI } from '../director/controls'
import { Director } from '../director/director'
import { Dialog } from './dialog'
import { lenses, preset } from './lenses'
import { panels, type Studio } from './use-studio'

function Toggle({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button className="toggle" role="switch" aria-checked={on} onClick={toggle}>
      {label}
      <i />
    </button>
  )
}
function Setup({ s }: { s: Studio }) {
  const c = s.camera
  return (
    <>
      {c.devices.length > 1 && (
        <label className="source">
          Camera
          <select disabled={s.busy} value={c.deviceId} onChange={e => void c.start(c.facing, e.target.value)}>
            {c.devices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || 'Camera ' + (i + 1)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Toggle label="Mirror frame" on={s.mirror} toggle={() => s.setFlip(v => !v)} />
      <Toggle label="Composition grid" on={s.grid} toggle={() => s.showGrid(!s.grid)} />
      <Toggle label="Face & hand tracking" on={s.tracking} toggle={() => s.track(!s.tracking)} />
      <p className="fine">
        Pinch your thumb and index finger together to switch lenses. Tracking runs here on your device. Face and
        hand guides stay out of photos and video.
      </p>
      {s.tracking && <p role="status">{s.gestures.status}</p>}
      <p className="fine">
        The 3D surface estimates relative depth from one camera. Fast movements, reflections and fine details can
        be less accurate.
      </p>
    </>
  )
}
export function Panel({ s }: { s: Studio }) {
  const { panel, settings, update } = s
  if (!panel || !s.camera.video || !s.canvas.current) return null
  return (
    <Dialog title={panels[panel]} close={() => s.open(null)} kind={panel}>
      {panel === 'director' ? (
        <Director
          settings={settings}
          update={update}
          video={s.camera.video}
          canvas={s.canvas.current}
          mirror={s.mirror}
        />
      ) : panel === 'setup' ? (
        <Setup s={s} />
      ) : (
        <>
          {panel === 'tune' && (
            <div className="tune-title">
              {lenses[settings.style]}
              <button className="plain" onClick={() => s.update(preset(settings.style))}>
                <RefreshCcw />
                Reset
              </button>
            </div>
          )}
          <ControlsUI settings={settings} update={update} lensesOpen={panel === 'lenses'} />
        </>
      )}
    </Dialog>
  )
}
