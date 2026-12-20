import * as T from 'three'
import type { Position } from '../graph/types'
import { bounds } from '../graph/layout'
const pitch = 0.635,
  angle = 0.698
export function floorPoint([x, y]: Position) {
  const d = y / Math.sin(pitch)
  return new T.Vector3(x * Math.cos(angle) + d * Math.sin(angle), 0, d * Math.cos(angle) - x * Math.sin(angle))
}
export type Movement = 'in' | 'out' | 'reset' | 'left' | 'right' | 'overhead' | 'focus' | 'fit' | 'follow'
export function makeView(positions: Record<string, Position>, stage = false) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300)
  let space = bounds(positions)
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
    const top = stage ? 55 : mini ? 52 : h < 700 ? 72 : 89,
      bottom = stage ? 52 : mini ? 79 : portrait ? 177 : h < 700 ? 138 : 161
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
  let flight: { time: number; from: T.Vector3; to: T.Vector3; zoom: number; end: number } | undefined
  function travel(time: number) {
    if (!flight) return false
    const p = T.MathUtils.clamp((time - flight.time) / 690, 0, 1)
    const u = p * p * (3 - 2 * p)
    target.lerpVectors(flight.from, flight.to, u)
    zoom = T.MathUtils.lerp(flight.zoom, flight.end, u) - Math.sin(Math.PI * u) * 0.14
    if (p >= 1) flight = undefined
    apply()
    return true
  }
  function magnify(n: number) {
    flight = undefined
    zoom = T.MathUtils.clamp(zoom * n, 0.38, 4)
    apply()
  }
  function orbit(x: number, y: number) {
    flight = undefined
    yaw -= x * 0.006
    tilt = T.MathUtils.clamp(tilt + y * 0.005, 0.25, 1.49)
    apply()
  }
  function delta(x: number, y: number) {
    const s = (camera.right * 2) / (camera.view!.fullWidth * zoom)
    return new T.Vector3(-x * s, 0, (-y * s) / Math.sin(tilt)).applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
  }
  function pan(x: number, y: number) {
    flight = undefined
    target.add(delta(x, y))
    target.clampLength(0, 50)
    apply()
  }
  function control(cmd: Movement, location?: T.Vector3, instant = false) {
    flight = undefined
    if (cmd === 'in' || cmd === 'out') return magnify(cmd === 'in' ? 1.2 : 1 / 1.2)
    if ((cmd === 'focus' || cmd === 'follow') && location) {
      const end = cmd === 'focus' ? 1.65 : 1.44
      const to = location.clone()
      to.y = 0.67
      if (!instant) {
        flight = { time: performance.now(), from: target.clone(), to, zoom, end }
        return
      }
      target.copy(to)
      zoom = end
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
    frame(pos: Record<string, Position>) {
      space = bounds(pos)
      home.copy(floorPoint([space.x, space.y]))
      control('fit')
      resize(width, height)
    },
    travel,
    get flying() {
      return !!flight
    },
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
