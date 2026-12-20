import { useMemo, useState } from 'react'
import { checkChoice, decodeMission, goal, keyOf, missions, type Mission } from '../graph/missions'
import { route } from '../graph/paths'
import type { Room } from '../graph/types'

export function useMissions(room: Room, suggested: string[], params: URLSearchParams, level: string) {
  const list = useMemo(() => missions(room, suggested), [room, suggested])
  const [active, set] = useState(() => decodeMission(room, params.get('mission') ?? ''))
  const [found, mark] = useState<string[]>([])
  const [feedback, say] = useState('')
  const [hint, reveal] = useState(false)
  const storage = 'coderoom.v2.' + room.repo + '@' + room.sha + ':' + level
  const [wins, score] = useState<string[]>(() => {
    try {
      if (!room.local) {
        const data = JSON.parse(localStorage.getItem(storage) ?? '[]')
        if (Array.isArray(data)) return data.filter(k => typeof k === 'string' && decodeMission(room, k))
      }
    } catch {
      /* Private mode */
    }
    return []
  })
  const targets = active ? goal(room, active) : []
  const done = !!active && targets.length === found.length
  const current = active?.type === 'route' ? (found.at(-1) ?? active.a) : (active?.a ?? '')
  const next = active?.type === 'route' ? route(room, current, active.b)[1] : targets.find(t => !found.includes(t))
  const trail = useMemo(
    () => (active ? [...(active.type === 'hunt' ? [] : [active.a]), ...found] : []),
    [active, found],
  )
  function start(m?: Mission) {
    set(m)
    mark([])
    say('')
    reveal(false)
  }
  function choose(id: string) {
    if (!active || done || !id) return
    const message = checkChoice(room, active, found, id)
    say(message)
    if (message) return
    reveal(false)
    mark([...found, id])
    const key = keyOf(active)
    if (found.length + 1 === targets.length && !wins.includes(key)) {
      const keys = [...wins, key]
      score(keys)
      try {
        if (!room.local) localStorage.setItem(storage, JSON.stringify(keys))
      } catch {
        /* In-memory only */
      }
    }
  }
  return { active, list, wins, found, feedback, targets, done, current, trail, next, hint, reveal, start, choose }
}
