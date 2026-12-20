import { useEffect, useState } from 'react'
import { Renderer } from '@openuidev/react-lang'
import type { Game } from '../hooks/use-playground'
import { library } from './library'
import { Controls } from './controls'
import { outline } from '../graph/outline'
import { localPlan, parsePlan } from './program'

const answers = new WeakMap<Game['room'], Map<string, string>>()

export function Answer({ g }: { g: Game }) {
  const { room, question, selected } = g
  const [attempt, retry] = useState(0)
  const teaching =
    question.startsWith('Teach me this repo. Build a guided tour and a mission from ') && g.suggested.length > 1
  const [response, set] = useState(() => (teaching ? localPlan(room, question, selected) : ''))
  const [state, status] = useState('Building controls…')
  const [reason, explain] = useState('')
  useEffect(() => {
    const op = new AbortController()
    status(teaching ? 'Local preview · Asking Nebius…' : 'Building controls…')
    const cache = answers.get(room) ?? new Map<string, string>()
    const key = JSON.stringify([question, selected])
    const cached = cache.get(key)
    if (cached) {
      set(cached)
      status('Nebius · OpenUI')
      return
    }
    const nodes = room.nodes.map(({ id, name, language, kind, file, description, files, line }) => ({
      id,
      name: name.slice(0, 80),
      language,
      kind,
      file: file.slice(0, 160),
      declarations:
        room.local || line
          ? []
          : outline(room.texts?.get(file) ?? '', file)
              .slice(0, 5)
              .map(s => s.name.slice(0, 32)),
      count: files.length,
      role: g.sample ? description : undefined,
      line,
    }))
    const edges = room.edges.map(e => [e.from, e.to])
    async function run() {
      try {
        if (room.local || location.protocol === 'file:') throw Error('Local only')
        const r = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            selected,
            nodes,
            edges,
            layer: room.layer ?? 'components',
            itinerary: teaching ? g.suggested : undefined,
          }),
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
        if (cache.size >= 12) cache.delete(cache.keys().next().value!)
        cache.set(key, last)
        answers.set(room, cache)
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
        explain(
          e instanceof Error && e.message === 'Rate limited'
            ? 'Request limit reached. Try again in a minute.'
            : 'No usable AI response.',
        )
        set(localPlan(room, question, selected))
        status('Local graph · OpenUI')
      }
    }
    void run()
    return () => op.abort()
  }, [room, question, selected, attempt])
  return (
    <div className="answer">
      <div className="question">{question}</div>
      <div className="mono" role="status">
        {state}
      </div>
      {state === 'Local graph · OpenUI' && (
        <small>
          {room.local ? 'Private folder mode.' : location.protocol === 'file:' ? 'Offline build.' : reason} Using
          rule-based graph tools.{' '}
          {!room.local && location.protocol !== 'file:' && (
            <button className="link" onClick={() => retry(n => n + 1)}>
              Retry AI
            </button>
          )}
        </small>
      )}
      <Controls.Provider value={g}>
        {response && <Renderer library={library} response={response} isStreaming={state.includes('streaming')} />}
      </Controls.Provider>
    </div>
  )
}
