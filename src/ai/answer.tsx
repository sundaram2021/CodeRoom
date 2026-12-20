import { useEffect, useState } from 'react'
import { Renderer } from '@openuidev/react-lang'
import type { Game } from '../hooks/use-playground'
import { Controls, library } from './library'
import { localPlan, parsePlan } from './program'

export function Answer({ g }: { g: Game }) {
  const { room, question, selected } = g
  const [response, set] = useState('')
  const [state, status] = useState('Building controls…')
  useEffect(() => {
    const op = new AbortController()
    const nodes = room.nodes.map(({ id, name, language, kind, file }) => ({
      id,
      name: name.slice(0, 80),
      language,
      kind,
      file: file.slice(0, 160),
    }))
    const edges = room.edges.map(e => [e.from, e.to])
    async function run() {
      try {
        if (room.local || location.protocol === 'file:') throw Error('Local only')
        const r = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, selected, nodes, edges }),
          signal: AbortSignal.any([op.signal, AbortSignal.timeout(35000)]),
        })
        if (!r.ok || !r.body || !r.headers.get('content-type')?.includes('text/plain'))
          throw Error(r.status === 429 ? 'Rate limited' : 'Nebius unavailable')
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
        let text = '',
          last = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          text += value
          const plan = parsePlan(
            text,
            nodes.map(n => n.id),
            edges,
          )
          if (plan && plan !== last) {
            last = plan
            set(plan)
            status('Nebius · streaming')
          }
        }
        if (!last) throw Error('Invalid model response')
        status('Nebius · OpenUI')
      } catch (e) {
        if (op.signal.aborted) return
        const guide = import.meta.env.ROOM_GUIDE
        if (guide && room.sha === guide.sha && question === guide.question && g.sample) {
          const replay = parsePlan(
            guide.plan,
            nodes.map(n => n.id),
            edges,
          )
          if (replay) {
            set(replay)
            status('Nebius · saved example')
            return
          }
        }
        set(localPlan(room, question, selected))
        status('Local graph · OpenUI')
      }
    }
    void run()
    return () => op.abort()
  }, [room, question, selected])
  return (
    <div className="answer">
      <div className="question">{question}</div>
      <div className="mono" role="status">
        {state}
      </div>
      {state.startsWith('Local') && (
        <small>{room.local ? 'Private folder mode.' : 'Nebius offline.'} Using rule-based graph tools.</small>
      )}
      <Controls.Provider value={g}>
        {response && <Renderer library={library} response={response} isStreaming={state.includes('streaming')} />}
      </Controls.Provider>
    </div>
  )
}
