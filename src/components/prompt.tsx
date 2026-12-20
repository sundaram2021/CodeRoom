import { useMemo, useState, useRef } from 'react'
import { ArrowRight, Sparkles, ChevronRight, Shuffle, Pencil, X, Lightbulb } from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { questions, type Idea } from '../guide/questions'
import { Modal } from './dialogs'

export function Prompt({ g }: { g: Game }) {
  const ideas = useMemo(() => questions(g), [g.room, g.selected, g.mode, g.path, g.failed])
  return (
    <div className="prompt-area">
      <Questions g={g} ideas={ideas} />
    </div>
  )
}

export function Questions({ g, ideas, compact = false }: { g: Game; ideas: Idea[]; compact?: boolean }) {
  const [open, show] = useState(false)
  const [draft, write] = useState<string>()
  const [pick, choose] = useState({ key: '', index: 0 })
  const input = useRef<HTMLInputElement>(null)
  const key = ideas.map(i => i.question).join('\n')
  const index = pick.key === key ? pick.index : 0
  const idea = ideas[index]
  const editing = draft !== undefined
  const text = draft ?? idea?.question ?? ''
  function submit(chosen?: Idea) {
    show(false)
    write(undefined)
    if (chosen?.run) chosen.run()
    else if (chosen) g.query(chosen.question, chosen)
    else if (text.trim()) g.query(text)
  }
  const another = () => choose({ key, index: (index + 1) % ideas.length })
  const toggle = () => {
    write(editing ? undefined : '')
    if (!editing) input.current?.focus()
    else input.current?.blur()
  }
  return (
    <div className={compact ? 'next-question' : 'start-question'}>
      <form
        className="question-form"
        onSubmit={e => {
          e.preventDefault()
          submit(!editing || text === idea?.question ? idea : undefined)
        }}
      >
        <Sparkles size={compact ? 15 : 19} />
        <input
          ref={input}
          id="ask"
          maxLength={400}
          aria-label={compact ? 'Follow up' : 'Ask CodeRoom'}
          autoComplete="off"
          value={text}
          title={text}
          placeholder={compact ? 'Ask a follow-up…' : 'Ask about this code…'}
          onFocus={e => {
            if (!editing) e.target.select()
          }}
          onClick={e => {
            if (!editing) e.currentTarget.select()
          }}
          onKeyDown={e => {
            if (e.key === 'Escape') {
              write(undefined)
              e.currentTarget.blur()
              e.stopPropagation()
            }
          }}
          onChange={e => write(e.target.value)}
        />
        <button
          className="primary"
          aria-label={compact ? 'Update workspace' : 'Ask'}
          title={text}
          disabled={!text.trim()}
        >
          {!compact && <span>{editing ? 'Ask' : 'Show me'}</span>}
          <ArrowRight size={17} />
        </button>
      </form>
      <div className="question-links">
        {ideas.length > 1 && (
          <button onClick={() => show(true)}>
            <Lightbulb size={14} />
            More ideas
          </button>
        )}
        {!editing && ideas.length > 1 && !compact && (
          <button onClick={another}>
            <Shuffle size={14} />
            Shuffle
          </button>
        )}
        <button onClick={toggle}>
          {editing ? <X size={14} /> : <Pencil size={13} />}
          {editing ? 'Suggestions' : 'Ask my own'}
        </button>
      </div>
      {open && (
        <Modal title="Try a question" close={() => show(false)}>
          <div className="idea-list">
            {ideas.map(i => (
              <button key={i.question} onClick={() => submit(i)}>
                <span>
                  <strong>{i.label}</strong>
                  <small>{i.label !== i.question ? i.question : null}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
