import { FaceLandmarker, HandLandmarker } from '@mediapipe/tasks-vision'
import loader from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import type { Network, Request, Signal } from './protocol'

const send = (message: Signal) => self.postMessage(message)

function wires(input: typeof FaceLandmarker.FACE_LANDMARKS_TESSELATION): Network {
  const kept = new Set<number>()
  const pairs: Network = []
  for (const { start, end } of input) {
    const index = Math.min(start, end) * 512 + Math.max(start, end)
    if (kept.has(index)) continue
    kept.add(index)
    pairs.push([start, end])
  }
  return pairs
}

// Each task consumes its module factory. Distinct URLs let both initialize in the same module worker.
function files(task: string) {
  return { wasmLoaderPath: loader + '#' + task, wasmBinaryPath }
}

async function model(name: string) {
  const response = await fetch('/models/' + name + '.task')
  if (!response.ok) throw Error('Model not available')
  return new Uint8Array(await response.arrayBuffer())
}

async function load() {
  const [faceData, handData] = await Promise.all([model('face'), model('hand')])
  const face = await FaceLandmarker.createFromOptions(files('face'), {
    baseOptions: { modelAssetBuffer: faceData, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numFaces: 1,
  })
  const hand = await HandLandmarker.createFromOptions(files('hand'), {
    baseOptions: { modelAssetBuffer: handData, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
  })

  self.onmessage = ({ data: { bitmap, time } }: MessageEvent<Request>) => {
    try {
      const { width, height } = bitmap
      const mesh = face.detectForVideo(bitmap, time)
      const fingers = hand.detectForVideo(bitmap, time)
      send({
        frame: {
          width,
          height,
          time,
          face: mesh.faceLandmarks[0] ?? [],
          hand: fingers.landmarks[0] ?? [],
        },
      })
    } catch {
      send({ error: true })
    } finally {
      bitmap.close()
    }
  }
  send({
    mesh: {
      triangles: wires(FaceLandmarker.FACE_LANDMARKS_TESSELATION),
      edges: wires(FaceLandmarker.FACE_LANDMARKS_CONTOURS),
      iris: wires([...FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS, ...FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS]),
      joints: wires(HandLandmarker.HAND_CONNECTIONS),
    },
  })
}
void load().catch(() => send({ error: true }))
