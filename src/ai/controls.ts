import { createContext, useContext } from 'react'
import type { Game } from '../hooks/use-playground'
import { z } from 'zod/v4'
export const Controls = createContext<Game | null>(null)
export const useControls = () => useContext(Controls)!
export function useNode(id: string) {
  const g = useControls()
  return g.room.nodes.find(n => n.id === id)!
}
export const one = () => z.object({ id: z.string() }),
  two = () => z.object({ a: z.string(), b: z.string() })
