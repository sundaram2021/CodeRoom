import * as T from 'three'
import type { Link } from '../graph/types'
import { linkId } from '../graph/paths'
import type { Visual } from './visual'
type Centers = Record<string, T.Vector3>
function cable(edge: Link, centers: Centers) {
  const a = centers[edge.from],
    b = centers[edge.to]
  const d = a.distanceTo(b)
  function bend(t: number) {
    const m = a.clone().lerp(b, 0.5)
    m.x += (b.z - a.z) * t
    m.z -= (b.x - a.x) * t
    const curve = new T.QuadraticBezierCurve3(a, m, b)
    const pts = curve.getPoints(Math.ceil(d * 2))
    const collisions = Object.values(centers).filter(
      p => p !== a && p !== b && pts.some(x => x.distanceTo(p) < 1.17),
    )
    return { curve, score: collisions.length + Math.abs(t) }
  }
  return [0, 0.27, -0.27, 0.51, -0.51].map(bend).sort((a, b) => a.score - b.score)[0].curve
}
export function connections(scene: T.Scene, edges: Link[], centers: Centers) {
  const routes = edges.map((edge, i) => {
    const curve = cable(edge, centers)
    const length = curve.getLength()
    const line = new T.Mesh(
      new T.TubeGeometry(curve, 32, 0.027, 5),
      new T.MeshBasicMaterial({ transparent: true }),
    )
    line.position.y = 0.038
    scene.add(line)
    const halo = new T.Mesh(
      new T.TubeGeometry(curve, 32, 0.087, 5),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    )
    halo.position.y = 0.036
    scene.add(halo)
    return {
      curve,
      line,
      rate: 200,
      moving: true,
      color: '#9981fa',
      halo,
      edge,
      i,
      length,
      active: false,
      blocked: false,
    }
  })
  function update(v: Visual) {
    for (const r of routes) {
      const key = linkId(r.edge)
      r.active = v.hot.has(key)
      r.blocked = v.failed.has(r.edge.to) || v.failed.has(r.edge.from)
      const color = r.blocked ? '#ff526c' : r.active ? v.color : '#9981fa'
      const alpha = v.emphasis && !r.active && !r.blocked ? 0.15 : 1
      r.line.material.color.set(color)
      r.line.material.opacity = (r.active || r.blocked ? 1 : 0.68) * alpha
      r.color = color
      r.rate = v.rate
      r.moving = alpha === 1 && !r.blocked
      r.halo.material.color.set(color)
      r.halo.material.opacity = (r.active ? 0.29 : 0.085) * alpha
    }
  }
  function rebuild(id?: string) {
    for (const r of routes) {
      if (id && r.edge.from !== id && r.edge.to !== id) continue
      r.curve = cable(r.edge, centers)
      r.length = r.curve.getLength()
      for (const mesh of [r.line, r.halo]) {
        const radius = mesh.geometry.parameters.radius
        mesh.geometry.dispose()
        mesh.geometry = new T.TubeGeometry(r.curve, 32, radius, 5)
      }
    }
  }
  return { update, routes, rebuild }
}
