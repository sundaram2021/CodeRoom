export const kinds = ['client', 'service', 'data', 'external'] as const
export type Kind = (typeof kinds)[number]
export type Shape =
  | 'terminal'
  | 'stack'
  | 'store'
  | 'core'
  | 'antenna'
  | 'vault'
  | 'chip'
  | 'tower'
  | 'cache'
  | 'mail'
  | 'box'
  | 'bot'
  | 'cart'
  | 'billboard'
export type Position = [number, number]
export interface Part {
  id: string
  name: string
  kind: Kind
  shape: Shape
  language: string
  description: string
  file: string
  files: string[]
  at?: Position
  count?: number
  line?: number
  end?: number
}
export interface Link {
  from: string
  to: string
  proof: string
  path: string
  line?: number
}
export interface Room {
  review?: import('../lib/review').Review
  stage?: 'order' | 'raft' | 'path' | 'review' | 'impact' | 'flow' | 'lesson'
  repo: string
  layer?: Layer
  parent?: string
  branch: string
  sha: string
  nodes: Part[]
  edges: Link[]
  note: string
  fileCount: number
  local?: boolean
  texts?: Map<string, string>
}
export type Mode = 'explore' | 'trace' | 'simulate' | 'missions'
export interface FileInfo {
  path: string
  text?: string
  size?: number
}
export type Progress = (value: string) => void
export type Layer = 'files' | 'symbols'
