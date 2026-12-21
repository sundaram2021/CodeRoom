import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'

const task = id =>
  'https://storage.googleapis.com/mediapipe-models/' +
  id +
  '_landmarker/' +
  id +
  '_landmarker/float16/1/' +
  id +
  '_landmarker.task'
const models = [
  [
    'depth-v2.onnx',
    'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx',
    'fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d',
  ],
  ['face.task', task('face'), '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'],
  ['hand.task', task('hand'), 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'],
]

async function install([name, url, hash]) {
  const verify = bytes => createHash('sha256').update(bytes).digest('hex') === hash
  const path = 'public/models/' + name
  if (verify(await readFile(path).catch(() => Buffer.alloc(0)))) return
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(55000) })
      if (!response.ok) throw Error('HTTP ' + response.status)
      const bytes = Buffer.from(await response.arrayBuffer())
      if (!verify(bytes)) throw Error('Unexpected model digest')
      await writeFile(path, bytes)
      console.log('Verified', name)
      return
    } catch (e) {
      console.warn('Model download failed', name, e.message)
      if (i === 2) throw Error('Could not install ' + name)
      await wait(750 * (i + 1))
    }
  }
}
await mkdir('public/models', { recursive: true })
await Promise.all(models.map(install))
