const revision = '4472b7362082ad9968fee890ca0f1e5aca36b93d'
const local = '/models/depth-v2.onnx'
const remote =
  'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/' +
  revision +
  '/onnx/model_quantized.onnx'
const integrity = 'sha256-/PUfGyMDYrKGkLudGAm/BDHynK0gU04/WJvXKFVH8g0='

// Only model bytes are requested. Images are processed in this worker and never cached.
export async function weights() {
  const key = local + '?revision=' + revision
  const cache = await self.caches?.open('coderoom-depth-v1').catch(() => undefined)
  const saved = await cache?.match(key).catch(() => undefined)
  if (saved) {
    const data = await saved.arrayBuffer().catch(() => undefined)
    if (data && data.byteLength === 27258801) {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
      if ('sha256-' + btoa(String.fromCharCode(...hash)) === integrity) return data
    }
    await cache?.delete(key).catch(() => false)
  }
  for (const url of [local, remote]) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(55000),
        integrity,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) continue
      const data = await response.arrayBuffer()
      void cache?.put(key, new Response(data)).catch(() => undefined)
      return data
    } catch {
      // Some browsers block cross-origin model delivery. The default is the bundled local copy.
    }
  }
  throw Error('Depth model unavailable. Check your connection and retry.')
}
