import { Kit, dark, steel, light, black, white } from './kit'

export function terminal(k: Kit) {
  k.box(steel, 0, 0.369, -0.1, 1.28, 0.153, 0.78, 0.072)
  k.box(light, 0, 0.61, -0.2, 0.312, 0.42, 0.22, 0.05)
  k.box(white, 0, 1.249, -0.182, 1.72, 1.25, 0.676, 0.128)
  k.box(steel, 0, 1.249, -0.556, 1.34, 0.937, 0.26, 0.102)
  k.box(black, 0, 1.28, 0.14, 1.53, 1.017, 0.132, 0.061)
  k.box('#133642', 0, 1.28, 0.21, 1.393, 0.892, 0.026, 0.012, true)
  for (const sign of [1, -1]) {
    const x = sign * 0.33
    for (const dy of [-1, 1])
      k.box(k.hue, x, 1.28 + dy * 0.094, 0.235, 0.266, 0.071, 0.022, 0, true, 0, -sign * dy * 0.77)
  }
  k.box(white, 0, 1.284, 0.235, 0.071, 0.521, 0.022, 0, true, 0, -0.336)
  k.vents(0.47, 1.879, -0.341, 5)
  k.box(black, 0, 0.346, 0.571, 1.32, 0.096, 0.417, 0.04)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 10; i++) {
      k.box(i === 9 ? k.hue : light, -0.532 + i * 0.119, 0.405, 0.433 + j * 0.085, 0.099, 0.025, 0.058)
    }
}
export function antenna(k: Kit) {
  k.cyl(steel, 0, 0.434, 0, 0.65, 0.275)
  k.cyl(k.hue, 0, 0.572, 0, 0.602, 0.072, true)
  k.cyl(dark, 0, 0.712, 0, 0.541, 0.21, false, 0, 0.34)
  k.cyl(light, 0, 0.892, 0, 0.202, 0.355)
  k.cyl(steel, 0, 1.174, 0.03, 0.254, 0.39, false, 0.63, 0.819)
  k.cyl(dark, 0, 1.331, 0.145, 0.82, 0.071, false, 0.63)
  k.ring(white, 0, 1.37, 0.172, 0.819, 0.047, false, 2.201)
  k.ring(k.hue, 0, 1.381, 0.188, 0.665, 0.026, true, 2.201)
  k.cyl(light, 0, 1.63, 0.357, 0.046, 0.598, false, 0.63)
  k.cyl(k.hue, 0, 1.894, 0.55, 0.134, 0.207, true, 0.63)
}
export function box(k: Kit) {
  k.box('#ffc584', 0, 0.92, 0, 1.37, 1.264, 1.37, 0.051)
  for (const i of [-1, 1]) {
    k.box('#884c3b', i * 0.385, 0.924, 0, 0.14, 1.282, 1.386)
    k.box(k.hue, i * 0.385, 1.578, 0, 0.056, 0.03, 1.376, 0, true)
  }
  k.box(white, -0.02, 1.07, 0.693, 0.437, 0.314, 0.035)
  for (let i = 0; i < 5; i++) k.box(dark, -0.165 + i * 0.066, 1.072, 0.717, 0.023, 0.176, 0.019)
  k.box(dark, 0.694, 0.956, 0.202, 0.037, 0.352, 0.4)
  k.box(k.hue, 0.72, 0.956, 0.202, 0.021, 0.161, 0.218, 0, true)
}
export function mail(k: Kit) {
  k.box(steel, 0, 0.415, 0, 1.342, 0.215, 1.1, 0.06)
  k.box(dark, 0, 0.88, -0.169, 1.48, 0.924, 0.886, 0.121)
  k.box(white, 0, 1.061, 0.306, 1.604, 1.09, 0.27, 0.106)
  k.box('#4669b1', 0, 1.061, 0.431, 1.465, 0.921, 0.069, 0.032)
  for (const s of [1, -1]) {
    k.box(k.hue, s * 0.325, 1.228, 0.481, 0.87, 0.093, 0.034, 0, true, 0, 0.663 * s)
    k.box(light, s * 0.469, 0.885, 0.47, 0.607, 0.056, 0.024, 0, false, 0, -0.709 * s)
  }
  k.vents(0.25, 1.35, -0.41, 6)
}
export function bot(k: Kit) {
  k.cyl(steel, 0, 0.481, 0, 0.551, 0.38, false, 0, 0.359)
  k.ring(k.hue, 0, 0.54, 0, 0.47, 0.046)
  k.box(white, 0, 1.089, 0, 1.514, 0.993, 1.1, 0.234)
  k.box(black, 0, 1.094, 0.495, 1.29, 0.787, 0.242, 0.113)
  for (const i of [-1, 1]) {
    k.box(k.hue, i * 0.284, 1.106, 0.623, 0.121, 0.31, 0.055, 0.026, true)
    k.box(steel, i * 0.765, 1.063, 0, 0.206, 0.52, 0.475, 0.1)
  }
  k.cyl(steel, 0, 1.75, 0, 0.035, 0.4)
  k.add(new SphereGeometry(0.108, 12, 10), k.hue, 0, 1.953, 0, true)
}
import { SphereGeometry } from 'three'
