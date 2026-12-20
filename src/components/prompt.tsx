import { useState } from 'react'
import { ArrowUp, Sparkles, Route, Activity, Compass } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
export function Prompt({ g }: { g: Game }) {
  const [question, set] = useState('')
  function submit(text: string) {
    if (text.trim()) {
      g.query(text.slice(0, 400))
      set('')
    }
  }
  const get = (id: string) => g.room.nodes.find(n => n.id === id)?.name
  const first = get(g.suggested[0]),
    last = get(g.suggested.at(-1)!)
  const next = get(g.selected) || (g.sample ? 'Redis' : last)
  const suggestions = [
    {
      icon: Route,
      label: g.sample ? 'Trace checkout' : g.room.layer ? 'Follow references' : 'Trace a path',
      q: (g.room.layer ? 'Trace a static path from ' : 'Trace a request from ') + first + ' to ' + last,
    },
    g.room.layer || g.suggested.length < 2
      ? { icon: Activity, label: 'Explain ' + next, q: 'Explain ' + next + ' and show me the source.' }
      : { icon: Activity, label: 'What if ' + next + ' fails?', q: 'What if ' + next + ' fails?' },
    {
      icon: Compass,
      label: g.room.layer ? 'Teach me this map' : 'Teach me this repo',
      q: 'Teach me this repo. Build a guided tour and a mission from ' + first + ' to ' + last + '.',
    },
  ]
  return (
    <div className="prompt-area">
      {(g.mode !== 'trace' || g.path.length < 2 || g.question) && (
        <div className="suggestions">
          {suggestions.map(
            ({ icon: Icon, label, q }, i) =>
              (g.suggested.length > 1 || i === 1) && (
                <button key={i} onClick={() => submit(q)} title={q}>
                  <Icon size={13} />
                  <span className="elide">{label}</span>
                </button>
              ),
          )}
        </div>
      )}
      <form
        className="ask"
        onSubmit={e => {
          e.preventDefault()
          submit(question)
        }}
      >
        <Sparkles className="sparkle" size={20} />
        <input
          id="ask"
          maxLength={400}
          aria-label="Ask CodeRoom"
          autoComplete="off"
          value={question}
          placeholder="Ask about this architecture…"
          onChange={e => set(e.target.value)}
        />
        {!question && <kbd>⌘ K</kbd>}
        <button aria-label="Ask" disabled={!question.trim()}>
          <ArrowUp size={20} />
        </button>
      </form>
    </div>
  )
}
