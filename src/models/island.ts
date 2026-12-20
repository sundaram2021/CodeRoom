import { Kit, dark, steel, black } from './kit'
import { CylinderGeometry, IcosahedronGeometry } from 'three'
import { gold } from '../data/palette'

function pine(k: Kit, x: number, z: number, h: number, lit: boolean) {
  const base = 0.247
  k.cyl('#5b4636', x, base + h * 0.26, z, h * 0.05, h * 0.53, false, 0, h * 0.04, 5)
  for (let i = 0; i < 3; i++) {
    const width = (0.225 - i * 0.034) * h
    const cone = new CylinderGeometry(0, width, h * 0.48, 6)
    k.add(
      cone.rotateY(i * 0.36),
      ['#135649', '#17816b', lit ? '#4cdba1' : '#2fb587'][i],
      x,
      base + h * (0.46 + i * 0.169),
      z,
    )
  }
}
export function island(k: Kit, seed: number, compact: boolean) {
  k.box(black, 0, -0.26, 0, 1.94, 0.22, 1.94, 0.105)
  k.box('#1b3e40', 0, -0.139, 0, 2.15, 0.26, 2.15, 0.118)
  k.box('#355956', 0, -0.075, 0, 2.23, 0.088, 2.23, 0.043)
  k.box(dark, 0, 0.043, 0, 2.32, 0.21, 2.32, 0.1)
  k.box(k.hue, 0, 0.119, 0, 2.344, 0.036, 2.344, 0.018, true)
  k.box('#386361', 0, 0.159, 0, 2.4, 0.079, 2.4, 0.039)
  k.box('#28524e', 0, 0.211, 0, 2.35, 0.064, 2.35, 0.031)
  k.box('#192f34', 0, 0.246, 0, 1.87, 0.073, 1.83, 0.036)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      k.box(steel, x * 0.852, 0.28, z * 0.844, 0.114, 0.022, 0.11)
      k.box(k.hue, x * 0.85, 0.298, z * 0.84, 0.072, 0.015, 0.076, 0, true)
    }
  for (let i = -2; i <= 2; i++) {
    k.box(i === 0 ? gold : steel, i * 0.144, 0.04, 1.16, 0.097, 0.045, 0.02, 0, true)
    k.box(i === 0 ? gold : steel, 1.16, 0.04, i * 0.144, 0.02, 0.045, 0.097, 0, true)
  }
  for (const side of [-1, 1]) {
    k.box(black, side * 0.872, 0.035, 1.15, 0.215, 0.098, 0.039)
    k.box(black, 1.15, 0.035, side * 0.872, 0.039, 0.098, 0.215)
  }
  if (compact) return
  const high = 0.74 + (seed % 3) * 0.13
  pine(k, -0.959, -0.73, high, true)
  pine(k, -1, -0.21, high * 0.62, false)
  pine(k, 0.89, -0.92, high * 0.76, false)
  pine(k, -0.936, 0.642, 0.408, true)
  for (let i = 0; i < 4; i++) {
    const shrub = new IcosahedronGeometry(0.079 + i * 0.009)
    k.add(shrub, i % 2 ? '#439e72' : '#207861', 0.94 - i * 0.131, 0.283, 0.904 + (i % 2) * 0.08)
  }
  // A pair of path lights, plus a low bollard on the opposite corner.
  for (const [x, z, h] of [
    [1, 0.56, 0.51],
    [-0.676, 1, 0.16],
  ]) {
    k.cyl(dark, x, 0.25 + h / 2, z, 0.029, h, false, 0, 0.029, 6)
    k.cyl(black, x, 0.25 + h, z, 0.067, 0.08, false, 0, 0.067, 6)
    k.cyl('#ffe09b', x, 0.363 + h, z, 0.053, 0.15, true, 0, 0.053, 6)
    k.cyl(steel, x, 0.46 + h, z, 0.076, 0.049, false, 0, 0.057, 6)
  }
}
