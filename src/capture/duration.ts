// Chromium MediaRecorder writes an open-ended WebM segment. Supply a duration so
// players can show a timeline. Only edit that specific streaming header layout.
export async function withDuration(blob: Blob, milliseconds: number) {
  if (blob.type !== 'video/webm' || !(milliseconds > 0)) return blob
  const data = new Uint8Array(await blob.slice(0, 320).arrayBuffer())
  const matches = (at: number, ...bytes: number[]) => bytes.every((byte, i) => data[at + i] === byte)
  if (!matches(0, 0x1a, 0x45, 0xdf, 0xa3) || data[4] < 0x80 || data[4] === 0xff) return blob
  const segment = 5 + (data[4] & 127)
  if (!matches(segment, 0x18, 0x53, 0x80, 0x67, 1, 255, 255, 255, 255, 255, 255, 255)) return blob
  if (!matches(segment + 12, 0x15, 0x49, 0xa9, 0x66)) return blob
  const sizeAt = segment + 16
  const size = data[sizeAt]
  if (size < 0x80 || size + 11 >= 0xff) return blob
  const start = sizeAt + 1
  const end = start + (size & 127)
  // Millisecond timestamp scale, followed only by the encoding application names and Tracks.
  if (!matches(start, 0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40)) return blob
  let pos = start + 7
  for (const id of [0x4d80, 0x5741]) {
    if (!matches(pos, id >> 8, id & 255) || data[pos + 2] < 0x80) return blob
    pos += 3 + (data[pos + 2] & 127)
  }
  if (pos !== end || !matches(end, 0x16, 0x54, 0xae, 0x6b)) return blob
  const duration = new Uint8Array(11)
  duration.set([0x44, 0x89, 0x88])
  new DataView(duration.buffer).setFloat64(3, milliseconds)
  data[sizeAt] += duration.length
  return new Blob([data.subarray(0, end), duration, blob.slice(end)], { type: blob.type })
}
