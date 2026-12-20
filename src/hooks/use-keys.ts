import { useEffect } from 'react'
import type { Game } from './use-playground'
export function useKeys(g: Game) {
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.getElementById('ask')?.focus()
        return
      }
      if (e.key === 'Escape') {
        if (document.activeElement instanceof HTMLInputElement) {
          document.activeElement.blur()
          return
        }
        if (g.layers.error || g.layers.pending) g.layers.cancel()
        else if (g.question) g.ask('')
        else if (g.mode !== 'explore' || g.selected) g.inspect('')
        else if (g.room.layer) g.layers.back()
        else g.show(!g.panel)
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test((e.target as Element).tagName)) return
      switch (e.key.toLowerCase()) {
        case '/':
          e.preventDefault()
          g.change('explore')
          requestAnimationFrame(() => document.getElementById('filter')?.focus())
          break
        case 'r':
          g.control('reset')
          break
        case 'l':
          g.label(!g.labels)
          break
        case 'arrowleft':
          g.control('left')
          break
        case 'arrowright':
          g.control('right')
          break
        case '+':
        case '=':
          g.control('in')
          break
        case '-':
          g.control('out')
          break
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [g])
}
