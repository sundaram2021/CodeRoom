export type Capture = { url: string; blob: Blob; name: string; kind: 'photo' | 'video' }

export function createCapture(blob: Blob): Capture {
  const photo = blob.type.startsWith('image/')
  const ext = photo ? 'png' : blob.type.startsWith('video/mp4') ? 'mp4' : 'webm'
  const time = new Date().toISOString().replace(/[:.]/g, '-')
  return {
    blob,
    name: 'coderoom-' + time + '.' + ext,
    kind: photo ? 'photo' : 'video',
    url: URL.createObjectURL(blob),
  }
}

export function download({ url, name }: Capture) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
}

function asFile({ blob, name }: Capture) {
  return new File([blob], name, { type: blob.type.split(';')[0] })
}

export function canShare(media: Capture) {
  return !!navigator.share && !!navigator.canShare?.({ files: [asFile(media)] })
}

export async function share(media: Capture) {
  if (!canShare(media)) return download(media)
  try {
    await navigator.share({ files: [asFile(media)] })
  } catch (error) {
    if (!(error instanceof Error && error.name === 'AbortError')) throw error
  }
}
