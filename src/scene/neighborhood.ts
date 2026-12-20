import type { Group, Vector3 } from 'three'
import { floorPoint, type View } from './view'
import type { Position } from '../graph/types'
import type { Visual } from './visual'

function radial(v: Visual, portrait: boolean) {
  const [center, ...others] = [...v.focus]
  const n = others.length
  const pos: Record<string, Position> = { [center]: [0, 0] }
  if (n === 1) {
    pos[center] = portrait ? [0, -2.8] : [-3, 0]
    pos[others[0]] = portrait ? [0, 2.8] : [3, 0]
  } else {
    const dx = portrait ? 4.42 : 6.28,
      dy = portrait ? 6.4 : 4.84
    const factor = Math.max(1, n / 9)
    others.forEach((id, i) => {
      const a = (i * Math.PI * 2) / n + (portrait ? Math.PI / 2 : 0)
      pos[id] = [Math.cos(a) * dx * factor, Math.sin(a) * dy * factor]
    })
  }
  return pos
}
export function neighborhood(
  parts: { obj: Group; id: string }[],
  centers: Record<string, Vector3>,
  positions: Record<string, Position>,
  portrait: boolean,
  view: View,
  rebuild: (id?: string, focus?: Set<string>) => void,
) {
  let key = ''
  let saved: Record<string, Vector3> = {}
  let ring: Record<string, Position> | undefined
  function place() {
    for (const { obj, id } of parts) {
      const xy = ring?.[id]
      centers[id].copy(xy ? floorPoint(xy) : (saved[id] ?? floorPoint(positions[id])))
      obj.position.copy(centers[id])
    }
    rebuild(undefined, ring ? new Set(Object.keys(ring)) : undefined)
    view.frame(ring ?? positions)
  }
  function change(v: Visual, isolated: boolean) {
    const next = isolated && v.exploring ? [...v.focus].join('.') : ''
    if (next === key) return
    if (!key) saved = Object.fromEntries(parts.map(({ id }) => [id, centers[id].clone()]))
    key = next
    ring = key ? radial(v, portrait) : undefined
    place()
  }
  return {
    change,
    reset() {
      saved = {}
      place()
    },
    visible: (id: string) => !ring || id in ring,
  }
}
