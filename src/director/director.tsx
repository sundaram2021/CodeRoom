import { useEffect, useRef, useState } from 'react'
import { Aperture, LoaderCircle } from 'lucide-react'
import { validateProgram } from '../../server/vision/program'
import { ControlsUI } from './controls'
import type { Settings } from '../camera/lenses'
import { snapshot } from './frame'

type Props = {
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  mirror: boolean
  settings: Settings
  update: (next: Settings, dismiss?: boolean) => void
}

export function Director(props: Props) {
  const [program, show] = useState('')
  const [error, report] = useState('')
  const [pending, wait] = useState(false)
  const cancel = useRef<AbortController | null>(null)
  useEffect(() => () => cancel.current?.abort(), [])
  async function request() {
    if (pending) return
    const op = new AbortController()
    cancel.current = op
    wait(true)
    report('')
    const timeout = setTimeout(() => op.abort('timeout'), 32000)
    try {
      const image = snapshot(props.video, props.canvas, props.mirror)
      const response = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent: true, image }),
        cache: 'no-store',
        signal: op.signal,
      })
      if (response.status === 429) throw Error('The director is busy. Wait a minute before trying again.')
      if (!response.ok) throw Error('Could not analyze this frame. Try again or use manual controls.')
      const answer = validateProgram((await response.json()).program)
      if (!answer) throw Error('No usable settings for this view. Try another angle.')
      if (!op.signal.aborted) show(answer)
    } catch (e) {
      if (op.signal.aborted && op.signal.reason !== 'timeout') return
      report(
        op.signal.aborted
          ? 'Analysis timed out. Try again.'
          : e instanceof Error && !(e instanceof TypeError)
            ? e.message
            : 'Connection interrupted. Try again.',
      )
    } finally {
      clearTimeout(timeout)
      wait(false)
    }
  }
  return (
    <>
      {program ? (
        <ControlsUI {...props} program={program} />
      ) : (
        <>
          <h3>Find a look for this shot</h3>
          <p>Get framing advice and custom lenses for the light and composition in front of you.</p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="action" disabled={pending} onClick={request}>
        {pending ? <LoaderCircle className="spin" /> : <Aperture />}
        {pending ? 'Analyzing…' : program ? 'Analyze new frame' : 'Analyze one frame'}
      </button>
      <p className="fine">
        Sends one reduced-size camera image to Nebius each time you tap. No audio or video is sent.
      </p>
      {program && (
        <details>
          <summary>Inspect OpenUI</summary>
          <pre>{program}</pre>
        </details>
      )}
    </>
  )
}
