import { release } from './camera'
import { withDuration } from './duration'

type Finish = (blob?: Blob, warning?: string) => void

export function recordingSupported() {
  return typeof MediaRecorder !== 'undefined' && !!globalThis.HTMLCanvasElement?.prototype.captureStream
}

function encoder(stream: MediaStream, mic: boolean) {
  const types = [
    mic ? 'video/mp4;codecs=avc1,mp4a.40.2' : 'video/mp4;codecs=avc1',
    mic ? 'video/webm;codecs=vp8,opus' : 'video/webm;codecs=vp8',
    'video/mp4',
    'video/webm',
  ]
  for (const mimeType of types) {
    try {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue
      return new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 })
    } catch {
      // Some browsers advertise a format but lack an encoder for these tracks.
    }
  }
  return new MediaRecorder(stream)
}

// A single job owns only the rendered canvas track and the explicitly requested microphone.
export function videoJob(canvas: HTMLCanvasElement, finish: Finish) {
  let recorder: MediaRecorder | undefined
  let stream: MediaStream | undefined
  let endTimer: number | undefined
  let stopping = false
  let closed = false
  let started = 0
  let stopped = 0
  let warning = ''
  const parts: Blob[] = []

  function done(blob?: Blob, problem = warning) {
    if (closed) return
    closed = true
    window.clearTimeout(endTimer)
    release(stream)
    parts.length = 0
    finish(blob, problem)
  }

  function stop() {
    if (stopping || closed) return
    stopping = true
    stopped = performance.now()
    if (!recorder) return done()
    endTimer = window.setTimeout(() => done(undefined, 'The browser couldn’t finish the video.'), 12000)
    try {
      if (recorder.state !== 'inactive') recorder.stop()
    } catch {
      done(undefined, 'The browser couldn’t finish the video.')
    } finally {
      release(stream)
    }
  }

  async function start(mic: boolean) {
    let sound: MediaStream | undefined
    let asking = mic
    try {
      if (mic) {
        sound = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        if (closed) return release(sound)
        if (!sound.getAudioTracks().some(track => track.readyState === 'live')) throw Error('No live microphone')
      }
      asking = false
      stream = canvas.captureStream(30)
      sound?.getAudioTracks().forEach(track => stream!.addTrack(track))
      recorder = encoder(stream, mic)
      for (const track of stream.getTracks()) {
        track.addEventListener(
          'ended',
          () => {
            warning = 'A recording device disconnected.'
            stop()
          },
          { once: true },
        )
      }
      recorder.ondataavailable = event => {
        if (!closed && event.data.size) parts.push(event.data)
      }
      recorder.onerror = () => {
        warning = 'The video encoder stopped unexpectedly.'
        stop()
      }
      recorder.onstop = async () => {
        if (!parts.length) return done(undefined, warning || 'No video frames captured. Try a longer recording.')
        const type = (parts[0].type || recorder?.mimeType || 'video/webm').split(';')[0]
        release(stream)
        const blob = new Blob(parts, { type })
        done(await withDuration(blob, (stopped || performance.now()) - started).catch(() => blob))
      }
      started = performance.now()
      recorder.start(1000)
      return true
    } catch {
      release(sound)
      done(
        undefined,
        asking
          ? 'Microphone unavailable. Allow access or turn off the mic and try again.'
          : 'Couldn’t record the canvas. Try a different browser or take a photo.',
      )
    }
  }
  return { start, stop }
}
