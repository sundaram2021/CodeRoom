export type Facing = 'user' | 'environment'

export function release(stream?: MediaStream) {
  stream?.getTracks().forEach(track => track.stop())
}

export function cameraError(error: unknown) {
  const name = error instanceof Error ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Allow camera access in your browser settings, then try again.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Couldn’t find this camera. Check the connection or try another camera.'
    case 'AbortError':
    case 'NotReadableError':
      return 'Camera unavailable. Close other apps using it, then try again.'
    default:
      return 'Couldn’t start the camera. Check your browser permissions and try again.'
  }
}

export function detectFacing(label: string): Facing | undefined {
  if (/\b(back|rear|environment|world)\b/i.test(label)) return 'environment'
  if (/\b(front|user|face(time)?|selfie)\b/i.test(label)) return 'user'
}

async function request(facing: Facing, deviceId: string, signal: AbortSignal) {
  const target = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: facing } }
  try {
    const video = {
      ...target,
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 },
      resizeMode: { ideal: 'none' },
    }
    return await navigator.mediaDevices.getUserMedia({ audio: false, video })
  } catch (error) {
    if (!(error instanceof Error) || error.name !== 'OverconstrainedError' || deviceId) throw error
    signal.throwIfAborted()
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }
}

export async function openVideo(facing: Facing, deviceId: string, signal: AbortSignal, lost: () => void) {
  const stream = await request(facing, deviceId, signal)
  if (signal.aborted) {
    release(stream)
    signal.throwIfAborted()
  }
  const video = document.createElement('video')
  const track = stream.getVideoTracks()[0]
  let muted: number | undefined
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(muted)
      video.pause()
      video.srcObject = null
      release(stream)
    },
    { once: true },
  )
  if (!track || track.readyState !== 'live') throw new DOMException('Camera disconnected', 'NotFoundError')
  track.addEventListener('ended', lost, { signal })
  track.addEventListener(
    'mute',
    () => {
      window.clearTimeout(muted)
      muted = window.setTimeout(lost, 4000)
    },
    { signal },
  )
  track.addEventListener('unmute', () => window.clearTimeout(muted), { signal })
  video.addEventListener('error', lost, { signal })
  video.playsInline = true
  video.muted = true
  video.autoplay = true
  video.srcObject = stream
  const timer = window.setTimeout(lost, 12000)
  try {
    await video.play()
  } finally {
    window.clearTimeout(timer)
  }
  signal.throwIfAborted()
  const settings = track.getSettings()
  const actualFacing =
    settings.facingMode === 'user' || settings.facingMode === 'environment'
      ? settings.facingMode
      : (detectFacing(track.label) ?? facing)
  return { video, facing: actualFacing, deviceId: settings.deviceId ?? deviceId, label: track.label }
}
