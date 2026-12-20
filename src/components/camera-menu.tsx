import type { ReactNode } from 'react'
import { Camera } from 'lucide-react'
export function CameraMenu({ children }: { children: ReactNode }) {
  return (
    <details
      className="camera-menu"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          e.currentTarget.open = false
          e.currentTarget.querySelector('summary')?.focus()
        }
      }}
    >
      <summary className="glass" aria-label="Camera controls" title="Camera controls">
        <Camera size={17} />
      </summary>
      <div className="view-tools glass">{children}</div>
    </details>
  )
}
