import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import {
  ChevronDown,
  Share2,
  GitBranch,
  CircleHelp,
  PanelLeftOpen,
  Box,
  Route,
  FlaskConical,
  Plus,
  Mouse,
} from 'lucide-react'
import { useImport, type Importer } from './hooks/use-import'
import { useKeys } from './hooks/use-keys'
import { usePlayground } from './hooks/use-playground'
import { CodeView } from './components/code-view'
import { Prompt } from './components/prompt'
import { Sidebar } from './components/sidebar'
import { World } from './components/world'
import { IconButton } from './components/icon-button'
import { GithubMark } from './components/symbol'
import { ImportDialog, Help, Share } from './components/dialogs'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './styles/base.css'
import './styles/playground.css'
import './styles/sidebar.css'
import './styles/mobile.css'

const modes = [
  ['explore', 'Explore', Box],
  ['trace', 'Trace', Route],
  ['simulate', 'Simulate', FlaskConical],
] as const
function Workspace({ imp }: { imp: Importer }) {
  const g = usePlayground(imp.room, imp.params)
  const [dialog, open] = useState('')
  useKeys(g)
  const { room } = g
  return (
    <>
      <header>
        <div className="brand">
          <img alt="" src="/coderoom.svg" />
          CodeRoom
        </div>
        <span className="divider" />
        <button className="repo" title={room.repo} onClick={() => imp.setOpen(true)}>
          <GithubMark />
          <span className="elide">{room.repo.split('/').at(-1)}</span>
          <ChevronDown size={15} />
        </button>
        <span className="branch">
          <GitBranch size={14} />
          {room.branch}
        </span>
        <div className="right">
          <IconButton icon={CircleHelp} label="Help & shortcuts" size={18} onClick={() => open('help')} />
          <span className="divider" />
          <button className="secondary" onClick={() => imp.setOpen(true)} aria-label="Import repo">
            <Plus size={16} />
            <span>Import repo</span>
          </button>
          <button
            className="primary"
            disabled={room.local || location.protocol === 'file:'}
            title={
              location.protocol === 'file:'
                ? 'Open the hosted app to share'
                : room.local
                  ? 'Local folders stay private'
                  : 'Share a snapshot'
            }
            onClick={() => open('share')}
            aria-label="Share"
          >
            <Share2 size={15} />
            <span>Share</span>
          </button>
        </div>
      </header>
      <div className="workspace">
        {g.panel && <Sidebar g={g} />}
        <main>
          {!g.panel && (
            <IconButton
              className="glass expand"
              label="Open panel"
              icon={PanelLeftOpen}
              onClick={() => g.show(true)}
            />
          )}
          <nav className="glass">
            {modes.map(([key, label, Icon]) => (
              <button key={key} aria-pressed={g.mode === key} onClick={() => g.change(key)}>
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <World g={g} />
          <Prompt g={g} />
          <div className="hint">
            <Mouse size={14} />
            Drag to orbit <span>·</span> Drag a model to move it <span>·</span> Scroll to zoom
          </div>
        </main>
      </div>
      {g.spot && <CodeView spot={g.spot} room={room} close={() => g.peek(null)} />}
      {imp.open && <ImportDialog imp={imp} />}
      {dialog === 'help' && <Help close={() => open('')} />}
      {dialog === 'share' && <Share g={g} close={() => open('')} />}
    </>
  )
}
function App() {
  const imp = useImport()
  return <Workspace key={imp.revision} imp={imp} />
}
createRoot(document.getElementById('root')!).render(<App />)
