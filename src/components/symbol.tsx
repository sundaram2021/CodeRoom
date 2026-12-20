import {
  Monitor,
  ShoppingCart,
  Presentation,
  Server,
  Database,
  Cpu,
  SatelliteDish,
  Vault,
  Microchip,
  Building2,
  Layers3,
  Mail,
  Package,
  Bot,
  type LucideIcon,
} from 'lucide-react'
import type { Part, Shape } from '../graph/types'
import { colors } from '../data/palette'
const icons: Record<Shape, LucideIcon> = {
  terminal: Monitor,
  stack: Server,
  store: Database,
  core: Cpu,
  antenna: SatelliteDish,
  vault: Vault,
  chip: Microchip,
  tower: Building2,
  cache: Layers3,
  mail: Mail,
  box: Package,
  bot: Bot,
  cart: ShoppingCart,
  billboard: Presentation,
}
export function SymbolIcon({ node, size = 16 }: { node: Part; size?: number }) {
  const Icon = icons[node.shape]
  return <Icon aria-hidden size={size} color={colors[node.shape]} strokeWidth={1.85} />
}
export function GithubMark() {
  return (
    <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55v-2.13c-3.2.69-3.87-1.36-3.87-1.36-.53-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.97.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.99 10.99 0 0 1 5.75 0c2.2-1.49 3.15-1.18 3.15-1.18.64 1.59.24 2.76.12 3.05a4.48 4.48 0 0 1 1.18 3.1c0 4.43-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.15c0 .31.21.66.79.55A11.5 11.5 0 0 0 12 .8Z" />
    </svg>
  )
}
