import { Kit, dark, steel, light, black, white } from './kit'
export function stack(k: Kit, count = 3) {
  for (let i = 0; i < count; i++) {
    const y = 0.49 + i * 0.35
    k.box(dark, 0, y - 0.14, 0, 1.32, 0.15, 1.12, 0.05)
    k.box(i === count - 1 ? light : steel, 0, y, 0, 1.46, 0.316, 1.2, 0.063)
    k.box(black, 0, y, 0.599, 1.29, 0.22, 0.04, 0.02)
    k.box(k.hue, -0.32, y, 0.63, 0.49, 0.062, 0.03, 0, true)
    k.dots(0.25, y, 0.635, 4)
    for (let t = 0; t < 6; t++) k.box(dark, 0.73, y, -0.38 + t * 0.1, 0.018, 0.17, 0.053)
    k.box(k.hue, 0.735, y, 0.38, 0.017, 0.144, 0.053, 0, true)
  }
  k.vents(-0.32, 0.31 + count * 0.35, -0.3, 9, 0.44)
  k.vents(0.32, 0.31 + count * 0.35, -0.3, 9, 0.44)
}
export function core(k: Kit) {
  k.box(steel, 0, 0.416, 0, 1.49, 0.24, 1.42, 0.08)
  k.box(k.hue, 0, 0.56, 0, 1.38, 0.082, 1.32, 0.025, true)
  k.box(dark, 0, 1.06, 0, 1.4, 0.96, 1.34, 0.135)
  for (const i of [-1, 1]) {
    k.box(light, 0.62 * i, 1.06, 0, 0.19, 0.87, 1.38, 0.068)
    k.box(k.hue, 0.63 * i, 1.048, 0.696, 0.075, 0.58, 0.044, 0.02, true)
    for (let z = -3; z <= 3; z++) k.box(black, 0.718 * i, 1.06, z * 0.124, 0.03, 0.62, 0.062)
  }
  k.box(black, 0, 1.075, 0.661, 0.91, 0.67, 0.06, 0.03)
  k.box('#4d368c', 0, 1.075, 0.704, 0.54, 0.54, 0.032, 0.012, true, 0, 0.785)
  k.box(k.hue, 0, 1.075, 0.729, 0.35, 0.35, 0.02, 0, true, 0, 0.785)
  k.box(white, 0, 1.075, 0.745, 0.165, 0.165, 0.021, 0, true, 0, 0.785)
  k.cyl(steel, 0, 1.526, 0, 0.56, 0.07)
  for (const d of [0.22, 0.42]) k.ring(k.hue, 0, 1.575, 0, d, 0.031)
  k.cyl(white, 0, 1.574, 0, 0.13, 0.029, true)
}
export function cache(k: Kit) {
  for (let i = 0; i < 3; i++) {
    const y = 0.515 + i * 0.408
    k.cyl(black, 0, y - 0.14, 0, 0.62, 0.17)
    k.cyl(k.hue, 0, y - 0.101, 0, 0.727, 0.09, true)
    k.cyl(i === 2 ? '#c2cde0' : steel, 0, y + 0.064, 0, 0.747, 0.255)
    k.cyl(dark, 0, y + 0.045, 0, 0.752, 0.151)
    k.dots(-0.09, y + 0.049, 0.77, 3)
  }
  k.cyl(dark, 0, 1.535, 0, 0.576, 0.055)
  k.ring(k.hue, 0, 1.57, 0, 0.442, 0.041)
  for (let j = 0; j < 3; j++) k.box(k.hue, 0, 1.58, (j - 1) * 0.134, j === 1 ? 0.43 : 0.26, 0.028, 0.07, 0, true)
}
export function vault(k: Kit) {
  k.box(light, 0, 0.98, 0, 1.4, 1.36, 1.2, 0.12)
  k.box(steel, 0, 0.98, 0.59, 1.25, 1.18, 0.09, 0.045)
  k.box(dark, 0, 0.98, 0.66, 1.07, 1.02, 0.1, 0.05)
  k.cyl(black, 0, 1, 0.73, 0.406, 0.1, false, 1.571)
  k.ring(k.hue, 0, 1, 0.795, 0.36, 0.031, true, 0)
  k.cyl(steel, 0, 1, 0.81, 0.247, 0.112, false, 1.571)
  for (let i = 0; i < 3; i++) k.box(white, 0, 1, 0.878, 0.5, 0.062, 0.063, 0.014, false, 0, i * 1.047)
  k.cyl(k.hue, 0, 1, 0.93, 0.105, 0.073, true, 1.571)
  k.vents(0.32, 1.665, -0.32, 9)
  k.box(dark, 0.704, 0.98, 0, 0.03, 0.77, 0.59)
  k.box(k.hue, 0.727, 0.98, 0, 0.02, 0.09, 0.34, 0, true)
}
export function chip(k: Kit) {
  for (let i = -3; i <= 3; i++)
    for (const s of [-1, 1]) {
      k.box('#ebad55', s * 0.697, 0.421, i * 0.171, 0.235, 0.14, 0.074)
      k.box('#ebad55', i * 0.171, 0.421, s * 0.697, 0.074, 0.14, 0.235)
    }
  k.box(black, 0, 0.54, 0, 1.32, 0.39, 1.32, 0.078)
  k.box(k.hue, 0, 0.77, 0, 1.13, 0.086, 1.13, 0.038, true)
  k.box(steel, 0, 0.92, 0, 1.21, 0.26, 1.21, 0.066)
  k.box(dark, 0, 1.074, 0, 0.91, 0.106, 0.91, 0.044)
  k.ring(k.hue, 0, 1.14, 0, 0.339, 0.041)
  k.box(k.hue, 0, 1.14, 0, 0.088, 0.048, 0.453, 0, true, 0.38)
}
