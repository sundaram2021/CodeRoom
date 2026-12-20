import { z } from 'zod/v4'
const id = z.string().regex(/^[a-z0-9]{0,24}$/)
export const viewSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('explore'), node: id }),
  z.object({ mode: z.literal('trace'), from: id, to: id, step: z.number().int().min(0).max(23) }),
  z.object({ mode: z.literal('simulate'), down: z.array(id).max(24) }),
])
