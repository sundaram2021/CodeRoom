import { useStateField, type StateField } from '@openuidev/react-lang'
import { useState, useContext, createContext, useEffect, useMemo } from 'react'
import { useControls } from '../ai/controls'
import type { Design } from './blueprint'
import { sequence, pressure, picture, model, outcome } from './execution'
import { revision, spot } from './evidence'
import { start, transition, type Action } from './raft'

export const Blueprint = createContext<Design | null>(null)
type Fields = {
  cursor: StateField<number>
  topic: StateField<string>
  rate: StateField<number>
  fault: StateField<string>
  rev: StateField<number>
}
export function useLabState(props: Fields) {
  const p = useContext(Blueprint)!
  const g = useControls()
  const cursor = useStateField('cursor', props.cursor)
  const { value: rate, setValue: setRate } = useStateField('rate', props.rate)
  const { value: fault, setValue: faultValue } = useStateField('fault', props.fault)
  const { value: rev, setValue: setRev } = useStateField('rev', props.rev)
  const topic = useStateField('topic', props.topic)
  const r = revision(g.room, rev)
  const [cluster, setCluster] = useState(start)
  const [running, play] = useState(false)
  const [follow, track] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [copies, scale] = useState<Record<string, number>>(p.saved?.copies ?? {})
  const [buffer, queue] = useState(p.saved?.buffer ?? 100)
  const [cache, hit] = useState(p.saved?.cache ?? 0)
  const [qty, quantity] = useState(p.saved?.qty ?? 2)
  const [recovery, recover] = useState(p.saved?.recovery ?? 'none')
  const [reading, read] = useState(false)
  const ids = useMemo(() => sequence(r, p), [p.mode, p.ids.join('.'), r])
  const scene = useMemo(() => model(r, p.mode, ids), [p.mode, r, ids])
  const index = Math.min(Math.max(0, cursor.value || 0), ids.length - 1)
  const id = ids[index]
  const order = p.mode === 'order',
    flow = p.mode === 'flow',
    raft = p.mode === 'raft'
  const result = outcome(ids, fault, index, recovery, order)
  const end = order || p.mode === 'path' ? result.last : ids.length - 1
  const traffic = pressure(scene, ids, rate, copies, fault, buffer, cache)
  const selected = scene.nodes.find(n => n.id === id)!
  const visual = useMemo(
    () =>
      picture(
        scene,
        ids,
        id,
        fault,
        flow ? rate : 260,
        flow ? traffic.weak : '',
        cluster.offline.map(i => 'v' + i),
      ),
    [scene, ids, id, fault, rate, flow, traffic.weak, cluster.offline],
  )
  useEffect(() => {
    g.bookmark.current = {
      mode: p.mode,
      ids: p.ids,
      index,
      fault,
      rate,
      rev,
      qty,
      recovery,
      copies,
      buffer,
      cache,
    }
    return () => {
      g.bookmark.current = undefined
    }
  }, [p, index, fault, rate, rev, qty, recovery, copies, buffer, cache])
  const point = spot(g.room, p, index, rev, topic.value)
  const seek = (n: number) => {
    play(false)
    cursor.setValue(Math.max(0, Math.min(n, end)))
  }
  function fail(next: string) {
    play(false)
    if (order || p.mode === 'path') cursor.setValue(0)
    faultValue(next)
    recover('none')
  }
  function run() {
    if (running) return play(false)
    if (index >= end) cursor.setValue(0)
    play(true)
  }
  function vote(action: Action) {
    topic.setValue(action)
    setCluster(s => transition(s, action, index))
  }
  useEffect(() => {
    if (!running) return
    if (index >= end) {
      play(false)
      return
    }
    const timer = setTimeout(
      () => {
        if (!document.hidden) cursor.setValue(index + 1)
        else play(false)
      },
      (p.mode === 'lesson' ? 3500 : 1600) / speed,
    )
    return () => clearTimeout(timer)
  }, [running, index, end, speed, p.mode])
  return {
    p,
    g,
    r,
    scene,
    selected,
    point,
    ids,
    id,
    index,
    seek,
    end,
    fail,
    fault,
    rate,
    setRate,
    rev,
    setRev,
    order,
    raft,
    flow,
    running,
    play,
    run,
    follow,
    track,
    speed,
    setSpeed,
    copies,
    scale,
    buffer,
    queue,
    cache,
    hit,
    traffic,
    qty,
    quantity,
    recovery,
    recover,
    cluster,
    vote,
    result,
    visual,
    reading,
    read,
  }
}
export const Lab = createContext<ReturnType<typeof useLabState> | null>(null)
export const useLab = () => useContext(Lab)!
