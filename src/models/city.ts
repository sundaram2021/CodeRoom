import { Kit, steel, dark, light, black, white } from './kit'
import { gold, mint } from '../data/palette'
export function cart(k: Kit) {
  for (const x of [-0.42, 0.42])
    for (const z of [-0.32, 0.32]) {
      k.cyl(black, x, 0.451, z, 0.149, 0.114, false, Math.PI / 2, 0.149, 14)
      k.cyl(light, x, 0.451, z, 0.073, 0.141, false, Math.PI / 2, 0.073, 12)
    }
  k.box(steel, 0, 0.604, 0, 1.28, 0.094, 0.73, 0.04)
  for (const z of [-0.41, 0.41]) {
    k.tube(light, [-0.574, 0.589, z], [-0.76, 1.536, z], 0.05)
    k.tube(white, [0.54, 0.78, z], [0.712, 1.397, z], 0.043)
    for (let i = 0; i < 7; i++) k.box(steel, -0.494 + i * 0.168, 1.079, z, 0.044, 0.59, 0.046)
    for (const h of [0.803, 1.081, 1.368])
      k.box(h > 1.3 ? mint : light, 0, h, z, 1.463, 0.069, 0.075, 0.026, h > 1.3)
  }
  k.box(black, 0, 0.797, 0, 1.21, 0.135, 0.852, 0.039)
  for (const x of [-0.68, 0.68]) {
    k.box(white, x, 1.193, 0, 0.058, 0.363, 0.814, 0.027)
    k.box(mint, x, 1.368, 0, 0.079, 0.067, 0.881, 0.032, true)
  }
  k.cyl(gold, -0.756, 1.545, 0, 0.082, 0.98, true, Math.PI / 2, 0.082, 12)
  for (const x of [-0.31, 0.26]) {
    k.box(x > 0 ? '#dc9243' : white, x, 1.198, 0, 0.5, x > 0 ? 0.761 : 1, 0.688, 0.034)
    k.box(x > 0 ? '#ffcb71' : steel, x, 1.21, 0, 0.11, x > 0 ? 0.77 : 1, 0.711)
  }
}
export function billboard(k: Kit) {
  k.box(dark, 0, 0.475, 0, 1.43, 0.361, 0.837, 0.09)
  k.box(k.hue, 0, 0.536, 0, 1.435, 0.041, 0.845, 0.018, true)
  k.box(steel, 0, 0.812, 0, 0.27, 0.52, 0.3, 0.04)
  k.box(light, 0, 1.324, 0, 1.79, 1.087, 0.334, 0.105)
  k.box(black, 0, 1.324, 0.166, 1.66, 0.961, 0.121, 0.06)
  k.box('#174441', 0, 1.324, 0.23, 1.543, 0.84, 0.018, 0, true)
  k.box(gold, 0, 1.317, 0.259, 0.52, 0.52, 0.026, 0, true, 0, 0.785)
  for (const side of [-1, 1])
    for (const y of [-1, 1])
      k.box(mint, 0.532 * side, 1.324 + y * 0.083, 0.244, 0.255, 0.059, 0.033, 0, true, 0, -side * y * 0.78)
  k.box(black, 0, 1.316, 0.277, 0.139, 0.14, 0.018, 0, true, 0, 0.785)
  for (let i = -2; i <= 2; i++) k.box(white, i * 0.27, 1.898, 0, 0.149, 0.037, 0.126, 0.012, true)
}
export function skyline(k: Kit) {
  const towers = [
    [-0.32, -0.28, 2.07, 0.749],
    [0.389, -0.087, 1.409, 0.583],
    [-0.197, 0.382, 1.109, 0.931],
  ]
  for (const [x, z, h, w] of towers) {
    k.box(dark, x, 0.286 + h / 2, z, w, h, 0.589, 0.048)
    for (const side of [-1, 1]) {
      k.box(light, x + side * (w / 2 - 0.042), 0.299 + h / 2, z, 0.087, h, 0.632, 0.025)
    }
    for (let i = 0; i < Math.floor((h - 0.12) / 0.22); i++) {
      for (let j = 0; j < 3; j++) {
        const c = (i + j) % 5 === 1 ? gold : (i + j) % 3 === 2 ? '#306060' : mint
        k.box(c, x + (j - 1) * w * 0.238, 0.498 + i * 0.22, z + 0.304, w * 0.154, 0.097, 0.026, 0, true)
        k.box(c, x + w / 2 + 0.011, 0.498 + i * 0.22, z + (j - 1) * 0.155, 0.029, 0.079, 0.082, 0, true)
      }
    }
    k.box(white, x, h + 0.329, z, w + 0.048, 0.087, 0.684, 0.034)
    k.box(steel, x, h + 0.42, z, w * 0.63, 0.14, 0.411, 0.041)
  }
  k.cyl(light, -0.32, 2.615, -0.28, 0.02, 0.356, false, 0, 0.02, 6)
  k.cyl(gold, -0.32, 2.821, -0.28, 0.047, 0.073, true, 0, 0.047, 8)
}
