import { renderBudget } from './render-budget'
import {
  AdditiveBlending,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three'
import type { DepthFrame } from '../depth/live-depth'
import { depthMap } from './depth-map'
import { cameraTexture, crop, drawGate, bufferSize, softwareRenderer } from './viewport'
import { surfaceVertex } from './displacement'
import { surfaceFragment } from './surface'
import { scanLayer } from './scan'
import { boxes, boxFragment, boxVertex, dots, maxSamples, pointFragment, pointVertex } from './samples'

const styles = ['natural', 'portrait', 'clay', 'toon', 'voxel', 'points'] as const
export type LensStyle = (typeof styles)[number]
export type LensSettings = {
  style: LensStyle
  scan?: boolean
  mirror?: boolean
  relief?: number
  light?: number
  focus?: number
  warmth?: number
  exposure?: number
}

export function createLens(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  onLost?: (lost: boolean) => void,
  bounds = canvas,
) {
  const renderer = new WebGLRenderer({ canvas, alpha: false, preserveDrawingBuffer: true })
  // Draw order is explicit. The point positions exist only on the GPU.
  renderer.sortObjects = false
  renderer.setClearColor(0x040b14)
  const software = softwareRenderer(renderer)
  const grid = software ? 128 : 218
  const changed = drawGate()
  const budget = renderBudget(renderer.getContext() as WebGL2RenderingContext)
  const scene = new Scene()
  const camera = new PerspectiveCamera(54, 1, 0.1, 8)
  const depth = depthMap()
  const resolution = new Vector2()
  const frameSize = new Vector2(video.videoWidth, video.videoHeight)
  const cover = new Vector2(),
    sampleStep = new Vector2(),
    cells = new Vector2()
  const uniforms = {
    cameraImage: { value: cameraTexture(video) },
    depthImage: { value: depth.update(null) },
    resolution: { value: resolution },
    frameSize: { value: frameSize },
    cover: { value: cover },
    sampleStep: { value: sampleStep },
    cells: { value: cells },
    relief: { value: 0 },
    focus: { value: 0 },
    light: { value: 0 },
    warmth: { value: 0 },
    exposure: { value: 0 },
    style: { value: 0 },
    freshness: { value: 0 },
    useGuide: { value: false },
  }
  const surface = new Mesh(
    new PlaneGeometry(2, 2, grid, grid),
    new ShaderMaterial({
      uniforms,
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
    }),
  )
  const tiles = new Mesh(
    boxes(),
    new ShaderMaterial({
      uniforms,
      vertexShader: boxVertex,
      fragmentShader: boxFragment,
    }),
  )
  const cloud = new Points(
    dots(),
    new ShaderMaterial({
      uniforms,
      vertexShader: pointVertex,
      fragmentShader: pointFragment,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  )
  const scan = scanLayer(uniforms, grid)
  const models = [surface, tiles, cloud, scan]
  for (const obj of models) {
    obj.frustumCulled = false
    scene.add(obj)
  }
  let lost = false
  let disposed = false
  function suspend(event: Event) {
    event.preventDefault()
    lost = true
    release()
    onLost?.(true)
  }
  function resume() {
    uniforms.cameraImage.value = cameraTexture(video)
    uniforms.depthImage.value.needsUpdate = true
    lost = false
    onLost?.(false)
  }
  canvas.addEventListener('webglcontextlost', suspend)
  canvas.addEventListener('webglcontextrestored', resume)
  function size(mirror: boolean) {
    const vw = video.videoWidth,
      vh = video.videoHeight
    if (frameSize.x !== vw || frameSize.y !== vh) {
      uniforms.cameraImage.value.dispose()
      uniforms.cameraImage.value = cameraTexture(video)
      frameSize.set(vw, vh)
    }
    const w = bounds.clientWidth || vw,
      h = bounds.clientHeight || vh
    const [width, height] = bufferSize(w, h, software)
    if (width !== resolution.x || height !== resolution.y) {
      renderer.setSize(width, height, false)
      resolution.set(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const ratio = camera.aspect / (vw / vh)
    cover.set((mirror ? -1 : 1) * Math.min(ratio, 1), Math.min(1 / ratio, 1))
  }
  function draw(settings: LensSettings, frame?: DepthFrame | null) {
    if (disposed || lost || !video.videoWidth || !video.videoHeight || video.readyState < 2) return
    if (!budget.available()) return
    size(!!settings.mirror)
    uniforms.depthImage.value = depth.update(frame)
    const age = frame ? performance.now() - frame.timestamp : Infinity
    const trust = Math.min(1, Math.max(0, (6500 - age) / 2500))
    if (!changed(uniforms.cameraImage.value, resolution, settings, frame?.timestamp ?? -1, trust)) return
    const mode = styles.indexOf(settings.style)
    uniforms.style.value = mode
    uniforms.freshness.value = Math.max(0.002, trust)
    uniforms.useGuide.value = !!frame?.luma
    sampleStep.set(1.25 / (frame?.width || 1), 1.25 / (frame?.height || 1))
    uniforms.relief.value = settings.relief ?? 0.7
    uniforms.light.value = settings.light ?? 0.35
    uniforms.focus.value = settings.focus ?? (mode === 1 ? 0.75 : 0.1)
    uniforms.exposure.value = settings.exposure ?? 0
    uniforms.warmth.value = settings.warmth ?? 0
    surface.visible = mode < 4
    tiles.visible = mode === 4
    cloud.visible = mode === 5
    scan.visible = !!settings.scan && trust > 0
    if (!surface.visible) {
      const max = Math.max(resolution.x, resolution.y)
      const count =
        mode === 4 ? Math.min(software ? 115 : 185, Math.max(92, max / 7)) : Math.min(maxSamples, max / 2.7)
      const [x, y] = crop(resolution.x, resolution.y, count)
      cells.set(x, y)
      if (tiles.visible) tiles.geometry.instanceCount = x * y
      else cloud.geometry.setDrawRange(0, x * y)
    }
    renderer.render(scene, camera)
    budget.commit()
    return true
  }
  function release() {
    budget.clear()
    for (const obj of models) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
    depth.dispose()
    uniforms.cameraImage.value.dispose()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    canvas.removeEventListener('webglcontextlost', suspend)
    canvas.removeEventListener('webglcontextrestored', resume)
    if (!lost) release()
    renderer.dispose()
  }
  return { draw, dispose }
}
