import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const dark = '#1a2032',
  steel = '#56637e',
  light = '#acc0e1',
  white = '#eff4ff',
  black = '#0c0f1c'
type RGB = string
export class Kit {
  solid: T.BufferGeometry[] = []
  lit: T.BufferGeometry[] = []
  constructor(public hue: RGB) {}
  add(g: T.BufferGeometry, c: RGB, x: number, y: number, z: number, unlit = false, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed()
    const tint = new T.Color(c)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    ;(unlit ? this.lit : this.solid).push(g)
  }
  box(
    c: RGB,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    lit = false,
    ry = 0,
    rz = 0,
  ) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)
    this.add(g, c, x, y, z, lit, 0, ry, rz)
  }
  cyl(c: RGB, x: number, y: number, z: number, r: number, h: number, lit = false, rx = 0, top = r, sides = 32) {
    this.add(new T.CylinderGeometry(top, r, h, sides), c, x, y, z, lit, rx)
  }
  ring(c: RGB, x: number, y: number, z: number, r: number, t: number, lit = true, rx = Math.PI / 2) {
    this.add(new T.TorusGeometry(r, t, 6, 40), c, x, y, z, lit, rx)
  }
  tube(c: RGB, a: number[], b: number[], radius: number, lit = false) {
    const path = new T.LineCurve3(new T.Vector3(...a), new T.Vector3(...b))
    this.add(new T.TubeGeometry(path, 1, radius, 6), c, 0, 0, 0, lit)
  }
  dots(x: number, y: number, z: number, count: number, spacing = 0.092) {
    for (let i = 0; i < count; i++)
      this.box(i % 3 === 0 ? white : this.hue, x + i * spacing, y, z, 0.052, 0.045, 0.026, 0, true)
  }
  vents(x: number, y: number, z: number, count: number, w = 0.38) {
    for (let i = 0; i < count; i++) this.box(black, x, y, z + i * 0.071, w, 0.018, 0.03)
  }
  assemble() {
    const result = new T.Group()
    for (const batch of [this.solid, this.lit]) {
      if (!batch.length) continue
      const mat =
        batch === this.lit
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshPhongMaterial({ vertexColors: true, shininess: 32, specular: 0x293043 })
      const mesh = new T.Mesh(mergeGeometries(batch), mat)
      result.add(mesh)
      for (const geo of batch) geo.dispose()
    }
    return result
  }
}
export function dock(k: Kit) {
  k.box(black, 0, 0.035, 0, 1.86, 0.14, 1.86, 0.07)
  k.box(k.hue, 0, 0.116, 0, 1.93, 0.052, 1.93, 0.026, true)
  k.box(steel, 0, 0.184, 0, 1.96, 0.108, 1.96, 0.058)
  k.box('#30394f', 0, 0.22, 0, 1.91, 0.09, 1.91, 0.045)
  k.box(dark, 0, 0.267, 0, 1.76, 0.026, 1.76, 0.012)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      k.box(k.hue, 0.78 * x, 0.285, 0.81 * z, 0.18, 0.018, 0.026, 0, true)
      k.box(k.hue, 0.86 * x, 0.285, 0.74 * z, 0.026, 0.018, 0.14, 0, true)
      k.cyl(steel, 0.74 * x, 0.288, 0.72 * z, 0.04, 0.014)
    }
  for (let i = -2; i <= 2; i++) k.box(black, i * 0.09, 0.195, 0.98, 0.048, 0.046, 0.014)
}
