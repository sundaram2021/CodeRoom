import { Kit, steel, dark, white, light, black } from './kit'
import { gold } from '../data/palette'

export function documentStack(k: Kit, count: number) {
  const layers = Math.min(5, 1 + Math.ceil(count / 5))
  for (let i = 0; i < layers; i++) {
    const height = 0.389 + i * 0.145
    k.box(i === layers - 1 ? white : light, 0, height, 0, 1.16, 0.118, 1.51, 0.056)
    k.box(steel, -0.486, height, 0, 0.074, 0.127, 1.48)
  }
  const h = 0.332 + layers * 0.145
  for (let i = 0; i < 6; i++) {
    const width = [0.35, 0.64, 0.51, 0.22, 0.62, 0.44][i]
    k.box(i === 1 || i === 4 ? steel : dark, -0.295 + width / 2, h, i * 0.179 - 0.37, width, 0.046, 0.071)
  }
  k.box(k.hue, 0.121, h, -0.577, 0.841, 0.046, 0.087, 0, true)
  k.box(gold, 0.447, h, 0.512, 0.173, 0.065, 0.285, 0.022, true)
}
export function processor(k: Kit, lines: number, role: string) {
  const blocks = Math.min(5, 1 + Math.floor(Math.log2(1 + lines / 4)))
  for (let i = 0; i < blocks; i++) {
    const h = 0.338 + i * 0.155
    k.box(i === 0 ? steel : dark, 0, h, 0, 1.435, 0.127, 1.348, 0.059)
    for (let j = 0; j < 4; j++) {
      k.box(k.hue, -0.401 + j * 0.275, h, 0.68, 0.145, 0.044, 0.031, 0, true)
      k.box(i % 2 === 1 ? light : steel, 0.727, h, j * 0.275 - 0.421, 0.056, 0.062, 0.132)
    }
  }
  const y = 0.259 + blocks * 0.155
  k.box(steel, 0, y, 0, 1.36, 0.092, 1.283, 0.043)
  k.box(black, 0, y + 0.072, 0, 1.203, 0.081, 1.124, 0.037)
  if (role === 'tower') {
    for (let i = -1; i <= 1; i++) k.box(k.hue, 0, y + 0.132, i * 0.219, 0.752, 0.029, 0.105, 0, true)
  } else if (role === 'core') {
    k.ring(k.hue, 0, y + 0.122, 0, 0.4, 0.034)
    k.cyl(white, 0, y + 0.143, 0, 0.168, 0.053, true)
  } else {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        k.box(k.hue, x * 0.248, y + 0.139, z * 0.117, 0.09, 0.044, 0.335, 0, true, -x * z * 0.803)
      }
  }
}
