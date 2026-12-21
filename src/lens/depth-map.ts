import { DataTexture, LinearFilter, RGFormat } from 'three'
import type { DepthFrame } from '../depth/live-depth'

// R is normalized inverse depth and G is luma from the same camera exposure.
// Pack both in one texture so a sample always addresses the same source ray.
function makeMap(width: number, height: number) {
  const map = new DataTexture(new Uint8Array(width * height * 2), width, height, RGFormat)
  map.flipY = true
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function depthMap() {
  let map = makeMap(1, 1)
  let stamp = -1
  function update(frame: DepthFrame | null | undefined) {
    if (!frame || stamp === frame.timestamp) return map
    const { width, height, data, luma, timestamp } = frame
    const resized = map.image.width !== width || map.image.height !== height
    if (resized) {
      map.dispose()
      map = makeMap(width, height)
    }
    const packed = map.image.data as Uint8Array
    const blend = !resized && timestamp - stamp < 800 && stamp >= 0
    for (let i = 0; i < width * height; i++) {
      const j = i * 2
      const value = data[i]
      // Smooth small depth fluctuations only where the source stayed still.
      const stable = blend && luma && Math.abs(luma[i] - packed[j + 1]) < 14
      const delta = packed[j] - value
      packed[j] = stable && Math.abs(delta) < 24 ? Math.round(value + delta * 0.48) : value
      packed[j + 1] = luma?.[i] ?? 0
    }
    map.needsUpdate = true
    stamp = timestamp
    return map
  }
  return { update, dispose: () => map.dispose() }
}
