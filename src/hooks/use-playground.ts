import { useMemo, useState, useEffect, useRef } from 'react'
import { impact, longest, route } from '../graph/paths'
import type { Mode, Room } from '../graph/types'
import { useLoad } from './use-load'
import { visualize } from '../scene/visual'
import type { Movement } from '../scene/view'

export function usePlayground(room: Room, params: URLSearchParams) {
  const valid = (id: string | null) => room.nodes.find(n => n.id === id)?.id ?? ''
  const sample = room.repo === 'GoogleCloudPlatform/microservices-demo' && room.nodes[0]?.id === 'web'
  const suggested = useMemo(() => (sample ? ['web', 'checkout', 'payment'] : longest(room)), [room, sample])
  const [mode, setMode] = useState<Mode>(
    params.get('mode') === 'trace' ? 'trace' : params.get('mode') === 'simulate' ? 'simulate' : 'explore',
  )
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
  const [step, seek] = useState(0)
  const [playing, play] = useState(false)
  const [panel, show] = useState(() => window.innerWidth >= 800 || !!params.get('mode') || !!selected)
  const [motion, animate] = useState(true)
  const [labels, label] = useState(true)
  const [question, ask] = useState('')
  const [spot, peek] = useState<{ path: string; line?: number } | null>(null)
  const [zoom, setZoom] = useState(100)
  const view = useRef<{ control: (m: Movement, id?: string) => void } | null>(null)
  const control = (m: Movement, id = selected) => view.current?.control(m, id)
  const path = useMemo(() => route(room, start, end), [room, start, end])
  const load = useLoad(room, path, params)
  const affected = useMemo(() => impact(room, failed), [room, failed])
  const visual = useMemo(
    () => visualize(room, mode, selected, path, failed, affected, step, load.rate, load.estimate.weakest),
    [room, mode, selected, path, failed, affected, step, load.rate, load.estimate.weakest],
  )
  useEffect(() => {
    if (!playing) return
    if (step >= path.length - 1) {
      play(false)
      return
    }
    const id = setTimeout(() => seek(step + 1), 1450)
    return () => clearTimeout(id)
  }, [playing, step, path])
  function change(next: Mode) {
    setMode(next)
    show(true)
    select('')
    ask('')
    play(false)
    seek(0)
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
    if (mode === 'trace') {
      trace(start, id, false)
    } else if (mode === 'simulate') {
      show(true)
      toggle(id)
    } else inspect(id)
  }
  function query(text: string) {
    show(true)
    ask(text.trim())
    play(false)
  }
  function share() {
    const url = new URL(location.origin + location.pathname)
    const q = url.searchParams
    if (!sample) {
      q.set('repo', room.repo)
      q.set('rev', room.sha)
    }
    if (selected) q.set('node', selected)
    if (mode !== 'explore') q.set('mode', mode)
    if (mode === 'trace') {
      q.set('from', start)
      q.set('to', end)
      load.encode(q)
    }
    if (mode === 'simulate') q.set('down', failed.join(','))
    return url.href
  }
  return {
    room,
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
    motion,
    animate,
    labels,
    label,
    question,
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
    sample,
    suggested,
    load,
    spot,
    peek,
  }
}
export type Game = ReturnType<typeof usePlayground>
