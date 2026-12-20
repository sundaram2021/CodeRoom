import { useMemo, useState } from 'react'
import { flowEstimate, rateFrom } from '../graph/load'
import type { Room } from '../graph/types'

export function useLoad(room: Room, path: string[], params: URLSearchParams) {
  const [rate, setRate] = useState(rateFrom(params.get('rate')))
  const [copies, change] = useState<Record<string, number>>(() => {
    const values: Record<string, number> = {}
    for (const node of room.nodes) {
      const n = Number(params.get('replicas.' + node.id))
      if (Number.isInteger(n) && n >= 1 && n <= 8) values[node.id] = n
    }
    return values
  })
  const estimate = useMemo(() => flowEstimate(room, path, rate, copies), [room, path, rate, copies])
  function scale(id: string, value: number) {
    change(prev => ({ ...prev, [id]: Math.max(1, Math.min(8, value)) }))
  }
  function encode(q: URLSearchParams) {
    q.set('rate', String(rate))
    for (const [id, n] of Object.entries(copies)) q.set('replicas.' + id, String(n))
  }
  function reset() {
    setRate(200)
    change({})
  }
  return { rate, setRate, scale, estimate, reset, encode }
}
