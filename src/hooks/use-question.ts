import { useState } from 'react'
import type { Idea } from '../guide/questions'

export function useQuestion(initial: string, play: (on: boolean) => void) {
  const [state, set] = useState<{ question: string; idea?: Idea }>({ question: initial })
  function ask(question: string, idea?: Idea) {
    set({ question: question.trim(), idea })
  }
  function query(text: string, idea?: Idea) {
    play(false)
    ask(text, idea)
  }
  return { ...state, ask, query }
}
