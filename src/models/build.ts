import { Kit, dock } from './kit'
import * as compute from './compute'
import * as devices from './devices'
import type { Shape } from '../graph/types'
import { colors } from '../data/palette'
const models = { ...compute, ...devices, store: compute.cache, tower: (k: Kit) => compute.stack(k, 4) }
export function build(shape: Shape) {
  const kit = new Kit(colors[shape])
  dock(kit)
  models[shape](kit)
  return kit.assemble()
}
