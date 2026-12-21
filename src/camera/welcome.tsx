import { Camera, CircleHelp, Fingerprint, LoaderCircle, ShieldCheck, Sparkles, ScanLine } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from './dialog'
import { Preview } from './preview'
import type { Studio } from './use-studio'

function Help({ close }: { close: () => void }) {
  return (
    <Dialog title="How it works" close={close} kind="help">
      <h3>
        <ScanLine />
        Open a camera
      </h3>
      <p>
        Allow camera access. Your device estimates depth and wraps the live image around a 3D surface. It can only
        see what’s in the frame. Tap Depth to check the mesh.
      </p>
      <h3>
        <Sparkles />
        Choose your lens
      </h3>
      <p>
        Try six lenses or adjust the lighting. The optional AI director sends one image to Nebius when you tap
        Analyze. Its OpenUI controls change the look of your shot.
      </p>
      <h3>
        <Fingerprint />
        Capture a moment
      </h3>
      <p>
        Use Photo or Video to save the rendered view. Microphone access is optional. Enable tracking in settings to
        switch lenses with a pinch.
      </p>
      <button className="action" onClick={close}>
        Got it
      </button>
    </Dialog>
  )
}
export function Welcome({ camera: c }: { camera: Studio['camera'] }) {
  const [help, show] = useState(false)
  const pending = c.status === 'opening'
  return (
    <div className="welcome">
      <header>
        <span className="brand">
          <img width="38" height="38" src="/iris.svg" alt="" />
          CodeRoom
        </span>
        <button className="plain" onClick={() => show(true)}>
          <CircleHelp />
          How it works
        </button>
      </header>
      <main>
        <article>
          <div className="kicker">
            <i />
            Live 3D camera
          </div>
          <h1>
            Your world,
            <br />
            <em>in 3D.</em>
          </h1>
          <p>
            Turn your camera feed into a live 3D scene. Switch lenses, shape the light, and capture photos or
            video.
          </p>
          <button className="action launch" disabled={pending} onClick={() => void c.start()}>
            {pending ? <LoaderCircle className="spin" /> : <Camera />}
            {pending ? 'Opening camera…' : 'Open camera'}
          </button>
          {pending ? (
            <button className="plain" onClick={c.close}>
              Cancel
            </button>
          ) : c.error ? (
            <p role="alert">{c.error}</p>
          ) : (
            <div className="privacy">
              <ShieldCheck />
              Depth runs on your device
            </div>
          )}
        </article>
        <Preview />
      </main>
      <footer>
        <span>
          <b /> Camera off
        </span>
        <span>
          Powered by <strong>OpenUI</strong>
          <i /> <strong>Nebius</strong>
        </span>
      </footer>
      {help && <Help close={() => show(false)} />}
    </div>
  )
}
