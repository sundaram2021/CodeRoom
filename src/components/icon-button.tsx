import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; size?: number }
export function IconButton({ icon: Icon, label, size = 17, className = '', ...p }: Props) {
  return (
    <button className={'icon ' + className} title={label} aria-label={label} {...p}>
      <Icon size={size} />
    </button>
  )
}
