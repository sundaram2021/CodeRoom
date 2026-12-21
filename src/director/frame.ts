// Sample only the crop the user can see. The source frame excludes controls and tracking overlays.
export function snapshot(video: HTMLVideoElement, canvas: HTMLCanvasElement, mirror: boolean) {
  const { videoWidth: w, videoHeight: h } = video
  const ratio = canvas.width / canvas.height
  const width = Math.min(w, h * ratio),
    height = width / ratio
  if (!width || !height || video.readyState < 2) throw Error('Wait for the camera and try again.')
  const scale = Math.min(1, 768 / Math.max(width, height))
  const frame = document.createElement('canvas')
  frame.width = Math.round(width * scale)
  frame.height = Math.round(height * scale)
  const ctx = frame.getContext('2d')!
  if (mirror) {
    ctx.translate(frame.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, (w - width) / 2, (h - height) / 2, width, height, 0, 0, frame.width, frame.height)
  const url = frame.toDataURL('image/jpeg', 0.78)
  frame.width = frame.height = 0
  return url
}
