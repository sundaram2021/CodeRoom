import type { Shape } from '../graph/types'
// Gold marks entry points and destinations. Cool light identifies processing and storage.
export const mint = '#61edc4',
  aqua = '#81d2e5',
  gold = '#ffbf65'
export const colors: Record<Shape, string> = {
  terminal: gold,
  core: mint,
  stack: mint,
  tower: mint,
  store: aqua,
  antenna: aqua,
  vault: gold,
  cache: aqua,
  chip: gold,
  box: gold,
  mail: aqua,
  bot: mint,
  cart: mint,
  billboard: gold,
}
