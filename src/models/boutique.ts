import { Kit, steel, dark, black, white, light } from './kit'
import { gold, mint } from '../data/palette'

export function market(k: Kit) {
  k.box(white, 0, 1, -0.12, 1.83, 1.36, 1.42, 0.08)
  k.box(steel, 0, 1.71, -0.12, 1.96, 0.13, 1.54, 0.045)
  k.box(dark, 0, 1.8, -0.12, 1.77, 0.06, 1.39)
  for (const x of [-0.41, 0.41]) {
    k.box('#124444', x, 0.9, 0.604, 0.68, 0.92, 0.04)
    k.box('#2f8d85', x, 0.94, 0.63, 0.53, 0.74, 0.02)
    k.box('#95ebdc', x + 0.12, 1.05, 0.649, 0.052, 0.36, 0.016, 0, true, 0, -0.42)
  }
  k.box(dark, -0.39, 0.47, 0.72, 0.77, 0.3, 0.32, 0.03)
  for (let i = 0; i < 4; i++) k.box(i % 2 ? gold : mint, -0.65 + i * 0.166, 0.71, 0.74, 0.15, 0.19, 0.17, 0.018)
  for (let i = 0; i < 9; i++) {
    const c = i % 2 ? white : '#24af91'
    k.box(c, (i - 4) * 0.207, 1.46, 0.774, 0.207, 0.087, 0.55)
    k.box(c, (i - 4) * 0.207, 1.368, 1.013, 0.207, 0.24, 0.09, 0.04)
  }
  k.box(dark, 0, 1.95, -0.17, 0.96, 0.45, 0.105, 0.03)
  k.box(gold, 0, 1.92, -0.1, 0.31, 0.21, 0.038, 0.019, true)
  k.ring(gold, 0, 2.019, -0.092, 0.09, 0.022, true, 0)
  k.box(light, 0.94, 0.995, -0.128, 0.055, 0.8, 0.97, 0.019)
  for (let i = -1; i < 2; i++) k.box(dark, 0.98, 1, -0.128 + i * 0.25, 0.035, 0.61, 0.17)
}
export function van(k: Kit) {
  k.box(dark, 0, 0.55, 0.06, 1.13, 0.28, 1.96, 0.06)
  k.box('#ffaf50', 0, 1.07, -0.35, 1.22, 1.02, 1.27, 0.055)
  k.box(white, 0, 1.57, -0.35, 1.23, 0.07, 1.25, 0.02)
  k.box(white, 0, 0.878, 0.653, 1.15, 0.527, 0.814, 0.059)
  k.box('#163539', 0, 1.157, 0.55, 1.06, 0.369, 0.517, 0.031)
  k.box(mint, 0, 1.176, 0.815, 0.797, 0.17, 0.019, 0, true)
  k.box(white, 0, 1.364, 0.55, 1.15, 0.091, 0.622, 0.03)
  for (const side of [-1, 1]) {
    k.box(white, 0.62 * side, 1.083, -0.35, 0.023, 0.12, 0.85)
    k.box(gold, 0.427 * side, 0.843, 1.074, 0.19, 0.115, 0.034, 0.02, true)
    for (const z of [-0.6, 0.66]) {
      k.cyl(black, 0.537 * side, 0.512, z, 0.22, 0.193, false, Math.PI / 2)
      k.box(steel, 0.616 * side, 0.512, z, 0.08, 0.183, 0.168, 0.039)
    }
  }
  for (let i = 0; i < 3; i++) k.box(dark, 0, 0.718 + i * 0.065, 1.066, 0.44, 0.03, 0.025)
}
export function reader(k: Kit) {
  k.box(steel, 0, 0.476, 0, 1.31, 0.367, 1.74, 0.134)
  k.box(white, 0, 0.67, 0, 1.24, 0.185, 1.68, 0.09)
  k.box(black, 0, 0.791, -0.349, 1.017, 0.1, 0.681, 0.03)
  k.box('#177368', 0, 0.841, -0.349, 0.93, 0.022, 0.589)
  k.box(mint, -0.095, 0.886, -0.294, 0.28, 0.028, 0.088, 0, true, -0.782)
  k.box(mint, 0.1, 0.886, -0.37, 0.47, 0.028, 0.09, 0, true, 0.78)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      k.box(
        i === 3 ? (j === 2 ? mint : gold) : dark,
        (i - 1.5) * 0.252,
        0.815,
        0.182 + j * 0.2,
        0.206,
        0.103,
        0.141,
        0.025,
      )
  k.box('#0c4340', 0, 1.244, -0.693, 1.36, 0.933, 0.091, 0.041)
  k.box(mint, 0, 1.31, -0.639, 1.27, 0.628, 0.007)
  k.box('#17403d', 0, 1.459, -0.62, 1.275, 0.128, 0.026)
  k.box(gold, -0.416, 1.199, -0.59, 0.25, 0.158, 0.034, 0.025, true)
  k.dots(-0.155, 1.116, -0.592, 8)
}
export function voter(k: Kit) {
  for (let i = 0; i < 4; i++) {
    k.box(steel, 0, 0.49 + i * 0.362, 0, 1.41, 0.326, 1.23, 0.054)
    k.box(black, 0, 0.494 + i * 0.362, 0.606, 1.24, 0.21, 0.048)
    k.dots(-0.468, 0.493 + i * 0.362, 0.637, 3)
    k.box(mint, 0.35, 0.491 + i * 0.362, 0.638, 0.37, 0.032, 0.034, 0, true)
  }
  k.box(white, 0, 1.79, 0, 1.41, 0.084, 1.24, 0.039)
  k.ring(dark, 0, 1.843, 0, 0.341, 0.05, false)
  k.cyl(k.hue, 0, 1.871, 0, 0.211, 0.089, true)
}

// The elected voter's beacon stays attached when the rack is dragged.
export function beacon() {
  const kit = new Kit(gold)
  kit.ring(gold, 0, 2.13, 0, 0.435, 0.042)
  kit.cyl('#cc8d31', 0, 2.22, 0, 0.399, 0.18, false, 0, 0.446, 12)
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * i) / 3
    const x = 0.375 * Math.cos(angle),
      z = 0.375 * Math.sin(angle)
    kit.cyl(gold, x, 2.425, z, 0.173, 0.355, true, 0, 0.035, 5)
    kit.cyl(white, x, 2.621, z, 0.056, 0.079, true, 0, 0.047, 6)
  }
  return kit.assemble()
}
