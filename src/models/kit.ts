import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const dark = '#132933',
  steel = '#47626b',
  light = '#acc6c3',
  white = '#fff7dd',
  black = '#0a181b'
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
          : new T.MeshPhongMaterial({ vertexColors: true, shininess: 32, specular: 0x1f3339 })
      const mesh = new T.Mesh(mergeGeometries(batch), mat)
      result.add(mesh)
      for (const geo of batch) geo.dispose()
    }
    return result
  }
}
