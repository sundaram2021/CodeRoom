import { market, van, reader, voter } from './boutique'
import { Kit } from './kit'
import * as compute from './compute'
import * as devices from './devices'
import { island } from './island'
import { cart, billboard, skyline } from './city'
import { documentStack, processor } from './code'
import type { Part, Room } from '../graph/types'
import { colors } from '../data/palette'
const models = { ...compute, ...devices, cart, billboard, store: compute.cache, tower: skyline }
export function build(p: Part, index: number, room: Room) {
  const kit = new Kit(colors[p.shape])
  island(kit, index, !!room.layer || room.nodes.length > 16)
  if (room.stage === 'order' && p.id === 'web') market(kit)
  else if (room.stage === 'order' && p.id === 'payment') reader(kit)
  else if (room.stage === 'order' && p.id === 'shipping') van(kit)
  else if (room.stage === 'raft') voter(kit)
  else if (room.layer === 'files') documentStack(kit, p.count ?? 0)
  else if (room.layer === 'symbols') processor(kit, (p.end ?? 1) - (p.line ?? 1) + 1, p.shape)
  else models[p.shape](kit)
  const obj = kit.assemble()
  if (room.layer || room.nodes.length > 16) obj.scale.setScalar(room.nodes.length > 10 ? 0.76 : 0.88)
  return obj
}
