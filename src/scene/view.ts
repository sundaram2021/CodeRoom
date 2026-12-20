import * as T from 'three'
import type { Position } from '../graph/types'
import { bounds } from '../graph/layout'
const pitch = 0.635,
  angle = 0.698
export function floorPoint([x, y]: Position) {
  const d = y / Math.sin(pitch)
  return new T.Vector3(x * Math.cos(angle) + d * Math.sin(angle), 0, d * Math.cos(angle) - x * Math.sin(angle))
}
export type Movement = 'in' | 'out' | 'reset' | 'left' | 'right' | 'overhead' | 'focus' | 'fit'
export function makeView(positions: Record<string, Position>) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300)
  const space = bounds(positions)
  const home = floorPoint([space.x, space.y])
  let width = 1,
    height = 1,
    zoom = 1,
    yaw = angle,
    tilt = pitch
  const target = home.clone()
  function apply() {
    camera.position.setFromSphericalCoords(70, Math.PI / 2 - tilt, yaw).add(target)
    camera.lookAt(target)
    camera.zoom = zoom
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
  }
  function resize(w: number, h: number) {
    width = w
    height = h
    const portrait = w < 600 && h > 470
    const mini = h < 460
    const left = portrait ? 6 : 24,
      right = portrait ? 6 : 61
    const top = mini ? 52 : h < 700 ? 64 : 74,
      bottom = mini ? 79 : portrait ? 172 : h < 700 ? 133 : 153
    const vw = Math.max(100, w - left - right),
      vh = Math.max(100, h - top - bottom)
    const scale = Math.max(space.width / vw, space.height / vh)
    camera.setViewOffset(vw, vh, -left, -top, w, h)
    camera.right = (vw * scale) / 2
    camera.left = -camera.right
    camera.top = (vh * scale) / 2
    camera.bottom = -camera.top
    apply()
  }
  function magnify(n: number) {
    zoom = T.MathUtils.clamp(zoom * n, 0.38, 4)
    apply()
  }
  function orbit(x: number, y: number) {
    yaw -= x * 0.006
    tilt = T.MathUtils.clamp(tilt + y * 0.005, 0.25, 1.49)
    apply()
  }
  function delta(x: number, y: number) {
    const s = (camera.right * 2) / (camera.view!.fullWidth * zoom)
    return new T.Vector3(-x * s, 0, (-y * s) / Math.sin(tilt)).applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
  }
  function pan(x: number, y: number) {
    target.add(delta(x, y))
    target.clampLength(0, 50)
    apply()
  }
  function control(cmd: Movement, id?: string) {
    if (cmd === 'in' || cmd === 'out') return magnify(cmd === 'in' ? 1.2 : 1 / 1.2)
    if (cmd === 'focus' && id && positions[id]) {
      target.copy(floorPoint(positions[id]))
      target.y = 0.7
      zoom = 1.65
    }
    if (cmd === 'reset' || cmd === 'fit') {
      target.copy(home)
      zoom = 1
      yaw = angle
      tilt = pitch
    }
    if (cmd === 'left' || cmd === 'right') yaw += cmd === 'left' ? 0.32 : -0.32
    if (cmd === 'overhead') {
      tilt = tilt > 1 ? pitch : 1.48
    }
    apply()
  }
  const tmp = new T.Vector3()
  function project(v: T.Vector3) {
    tmp.copy(v).project(camera)
    return [(tmp.x + 1) * width * 0.5, (1 - tmp.y) * height * 0.5]
  }
  return {
    camera,
    control,
    delta,
    orbit,
    pan,
    magnify,
    resize,
    project,
    get scale() {
      return (zoom * camera.view!.fullWidth) / (camera.right * 2)
    },
    get zoom() {
      return zoom
    },
    get angle() {
      return yaw
    },
  }
}
export type View = ReturnType<typeof makeView>
