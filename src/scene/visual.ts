import { linkId } from '../graph/paths'
import type { Mode, Room } from '../graph/types'
export function visualize(
  room: Room,
  mode: Mode,
  selected: string,
  path: string[],
  failed: string[],
  affected: string[],
  step: number,
  rate: number,
  weakest: string,
) {
  const trace = mode === 'trace',
    sim = mode === 'simulate'
  const highlight = trace ? path : sim ? affected : selected ? [selected] : []
  const focus = new Set(highlight),
    hot = new Set<string>()
  const route = new Set(path.slice(1).map((to, i) => linkId({ from: path[i], to })))
  for (const e of room.edges) {
    const key = linkId(e)
    if (trace ? route.has(key) : sim ? focus.has(e.to) : e.from === selected || e.to === selected) {
      hot.add(key)
      if (!trace && !sim) {
        focus.add(e.from)
        focus.add(e.to)
      }
    }
  }
  return {
    leader: '',
    log: [] as number[],
    exploring: mode === 'explore',
    rate: trace ? rate : 200,
    weakest: trace ? weakest : '',
    selected: trace ? (path[step] ?? '') : selected,
    failed: new Set(sim ? failed : []),
    focus,
    hot,
    emphasis: focus.size > 0,
    color: sim ? '#ff9764' : trace ? '#ffca65' : '#69f5c7',
  }
}
export type Visual = ReturnType<typeof visualize>
