import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { weights } from './weights'
import { normalize, pixels } from './pixels'

ort.env.wasm.numThreads = 1

type Capture = { rgba: Uint8ClampedArray; width: number; height: number; timestamp: number }

function report(error: unknown) {
  self.postMessage({ error: error instanceof Error ? error.message : 'Depth estimation failed.' })
}

async function init() {
  const [model, binary] = await Promise.all([
    weights(),
    fetch(wasmUrl, { signal: AbortSignal.timeout(60000) }).then(response => {
      if (!response.ok) throw Error('Cannot load the depth runtime.')
      return response.arrayBuffer()
    }),
  ])
  self.postMessage({progress:'Preparing depth engine'})
  ort.env.wasm.wasmBinary = binary
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
  self.onmessage = async ({ data: { rgba, width, height, timestamp } }: MessageEvent<Capture>) => {
    try {
      const { rgb, luma } = pixels(rgba)
      const input = new ort.Tensor('float32', rgb, [1, 3, height, width])
      const outputs = await session.run({ [session.inputNames[0]]: input })
      const depth = outputs[session.outputNames[0]].data
      if (!(depth instanceof Float32Array) || depth.length !== width * height) {
        throw Error('Unsupported depth response.')
      }
      const data = normalize(depth)
      const frame = { data, width, height, timestamp, luma }
      self.postMessage({ frame }, { transfer: [data.buffer, luma.buffer] })
    } catch (error) {
      report(error)
    }
  }
  self.postMessage({ loaded: true })
}

void init().catch(report)
