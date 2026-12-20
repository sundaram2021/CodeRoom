import { keyOf, type Mission } from '../graph/missions'
import type { Mode } from '../graph/types'
import type { Layers } from '../hooks/use-layers'
import type { useLoad } from '../hooks/use-load'

export function snapshot(
  layers: Layers,
  mode: Mode,
  selected: string,
  start: string,
  end: string,
  failed: string[],
  load: ReturnType<typeof useLoad>,
  mission?: Mission,
  tour?: Record<string, string>,
  lens?: boolean,
) {
  const { room } = layers
  const url = new URL(location.origin + location.pathname)
  const q = url.searchParams
  if (layers.urlKey) q.set('in', layers.urlKey)
  if (mission) q.set('mission', keyOf(mission))
  if (layers.levels[0].room.nodes[0].id !== 'web') {
    q.set('repo', room.repo)
    q.set('rev', room.sha)
  }
  if (lens && (selected || mode === 'trace')) q.set('lens', '1')
  if (selected) q.set('node', selected)
  if (mode !== 'explore') q.set('mode', mode)
  if (mode === 'trace') {
    q.set('from', start)
    q.set('to', end)
    if (tour) q.set('tour', '1')
    else load.encode(q)
  }
  if (mode === 'simulate') q.set('down', failed.join(','))
  return url.href
}

export function initialMode(params: URLSearchParams, mission: boolean): Mode {
  const initial = params.get('mode')
  if (mission || initial === 'missions') return 'missions'
  return initial === 'trace' || initial === 'simulate' ? initial : 'explore'
}
