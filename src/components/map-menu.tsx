import { useState } from 'react'
import {
  Boxes,
  Route,
  Gamepad2,
  FlaskConical,
  PanelLeftOpen,
  LayoutGrid,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react'
import type { Game } from '../hooks/use-playground'
import { Modal } from './dialogs'

const modes = [
  ['explore', 'Explore', Boxes, 'Open components and read their source'],
  ['trace', 'Trace', Route, 'Follow a path between two points'],
  ['simulate', 'Simulate', FlaskConical, 'Switch off a dependency and see who uses it'],
  ['missions', 'Missions', Gamepad2, 'Solve challenges and earn XP'],
] as const
export function MapMenu({ g }: { g: Game }) {
  const [open, show] = useState(false)
  const reset = () => {
    g.change('explore')
    g.show(false)
  }
  return (
    <div className="map-menu">
      {g.mode !== 'explore' && (
        <button className="glass" onClick={reset}>
          <ArrowLeft size={15} />
          Map
        </button>
      )}
      {!g.panel && (
        <button className="glass" aria-label="Open panel" onClick={() => g.show(true)}>
          <PanelLeftOpen size={16} />
          {g.mode === 'explore' ? 'Browse' : modes.find(m => m[0] === g.mode)?.[1]}
        </button>
      )}
      <button className="glass" onClick={() => show(true)}>
        <LayoutGrid size={15} />
        Tools
      </button>
      {open && (
        <Modal title="Map tools" close={() => show(false)}>
          <nav className="idea-list" aria-label="Map tools">
            {modes.map(([mode, title, Icon, description]) => (
              <button
                key={mode}
                onClick={() => {
                  g.change(mode)
                  show(false)
                }}
              >
                <Icon size={19} />
                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </nav>
        </Modal>
      )}
    </div>
  )
}
