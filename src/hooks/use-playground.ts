import { useQuestion } from './use-question'
import { link, type Bookmark } from '../studio/bookmark'
import { opening } from '../studio/blueprint'
import { usePlayback } from './use-playback'
import { useMemo, useState, useRef } from 'react'
import { impact, longest, route } from '../graph/paths'
import type { Layers } from './use-layers'
import { useMissions } from './use-missions'
import { initialMode, snapshot } from '../lib/snapshot'
import type { Mission } from '../graph/missions'
import type { Mode } from '../graph/types'
import { useLoad } from './use-load'
import { visualize } from '../scene/visual'
import type { Movement } from '../scene/view'

export function usePlayground(layers: Layers) {
  const { room, params } = layers
  const valid = (id: string | null) => room.nodes.find(n => n.id === id)?.id ?? ''
  const sample =
    !room.layer && room.repo === 'GoogleCloudPlatform/microservices-demo' && room.nodes[0]?.id === 'web'
  const suggested = useMemo(() => (sample ? ['web', 'checkout', 'payment'] : longest(room)), [room, sample])
  const missions = useMissions(room, suggested, params, layers.urlKey)
  const [mode, setMode] = useState<Mode>(initialMode(params, !!missions.active))
  const bookmark = useRef<Bookmark | undefined>(undefined)
  const [selected, select] = useState(valid(params.get('node')))
  const [start, setStart] = useState(valid(params.get('from')) || suggested[0])
  const [end, setEnd] = useState(valid(params.get('to')) || suggested.at(-1)!)
  const [failed, fail] = useState(
    (params.get('down') ?? '')
      .split(',')
      .map(valid)
      .filter(Boolean)
      .filter((id, i, all) => all.indexOf(id) === i),
  )
  const [panel, show] = useState(
    () => (!!room.layer && window.innerWidth >= 800) || (!missions.active && (!!params.get('mode') || !!selected)),
  )
  const isTour = mode === 'trace' && params.has('tour')
  const [tour, setTour] = useState<Record<string, string> | undefined>(isTour ? {} : undefined)
  const [follow, setFollow] = useState(isTour)
  const lens = useState(params.has('lens'))
  const [motion, animate] = useState(true)
  const [labels, label] = useState(true)
  const [spot, setSpot] = useState<{ path: string; line?: number } | null>(null)
  const [zoom, setZoom] = useState(100)
  const view = useRef<{ control: (m: Movement, id?: string) => void } | null>(null)
  const control = (m: Movement, id = selected) => view.current?.control(m, id)
  const path = useMemo(() => route(room, start, end), [room, start, end])
  const { step, seek, playing, play } = usePlayback(path, !!tour)
  const { question, ask, query, idea } = useQuestion(opening(room, params, sample), play)
  const load = useLoad(room, path, params)
  const affected = useMemo(() => impact(room, failed), [room, failed])
  const mission = mode === 'missions' ? missions.active : undefined
  const trail = missions.trail
  const visual = useMemo(
    () =>
      mission
        ? visualize(
            room,
            mission.type === 'impact' ? 'simulate' : 'trace',
            '',
            trail,
            mission.type === 'impact' ? [mission.a] : [],
            trail,
            trail.length - 1,
            200,
            '',
          )
        : visualize(room, mode, selected, path, failed, affected, step, load.rate, load.estimate.weakest),
    [room, mission, trail, mode, selected, path, failed, affected, step, load.rate, load.estimate.weakest],
  )
  function change(next: Mode) {
    setTour(undefined)
    if (follow && (tour || next !== 'trace')) {
      control('fit')
      setFollow(false)
    }
    setMode(next)
    if (missions.active) missions.start()
    show(true)
    select('')
    ask('')
    play(false)
    seek(0)
  }
  function begin(m: Mission) {
    change('missions')
    missions.start(m)
    control('fit')
    if (innerWidth < 800) show(false)
  }
  function trace(a: string, b: string, auto = true) {
    change('trace')
    setStart(a)
    setEnd(b)
    play(auto)
  }
  function simulate(ids: string[]) {
    change('simulate')
    fail(ids)
  }
  function toggle(id: string) {
    fail(f => (f.includes(id) ? f.filter(n => n !== id) : [...f, id]))
  }
  function inspect(id: string) {
    change('explore')
    select(id)
  }
  function choose(id: string) {
    if (!id) {
      if (mode === 'explore' && selected) select('')
      return
    }
    if (tour && path.includes(id)) {
      play(false)
      seek(path.indexOf(id))
      return
    }
    if (mode === 'missions' && mission) {
      missions.choose(id)
    } else if (mode === 'trace') {
      trace(start, id, false)
    } else if (mode === 'simulate') {
      show(true)
      toggle(id)
    } else inspect(id)
  }
  const share = () =>
    link(
      snapshot(layers, mode, selected, start, end, failed, load, mission, tour, lens[0]),
      room,
      question ? bookmark.current : undefined,
    )
  function teach(a: string, b: string, notes: Record<string, string> = {}) {
    trace(a, b)
    setFollow(true)
    setTour(notes)
    if (innerWidth < 800) show(false)
  }
  return {
    lens,
    teach,
    tour,
    room,
    layers,
    missions,
    begin,
    mode,
    change,
    selected,
    select,
    inspect,
    start,
    end,
    failed,
    fail,
    step,
    seek,
    playing,
    play,
    panel,
    show,
    follow,
    setFollow,
    motion,
    animate,
    labels,
    label,
    question,
    idea,
    ask,
    query,
    zoom,
    setZoom,
    view,
    control,
    path,
    affected,
    visual,
    trace,
    simulate,
    toggle,
    choose,
    share,
    bookmark,
    sample,
    suggested,
    load,
    spot,
    peek: (value: typeof spot) => {
      play(false)
      setSpot(value)
    },
  }
}
export type Game = ReturnType<typeof usePlayground>
