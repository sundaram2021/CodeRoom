import { usePair } from './pair/use-pair'
import { PairButton } from './pair/pair-dialog'
import { Answer } from './ai/answer'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { ChevronDown, Share2, GitBranch, CircleHelp, Plus } from 'lucide-react'
import { MapMenu } from './components/map-menu'
import { useImport, type Importer } from './hooks/use-import'
import { useLayers, type Layers } from './hooks/use-layers'
import { useKeys } from './hooks/use-keys'
import { usePlayground } from './hooks/use-playground'
import { CodeView } from './components/code-view'
import { MissionDock } from './components/missions'
import { TraceDock } from './components/trace-dock'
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
import './styles/learn.css'
import './styles/studio.css'

import './styles/guide.css'
function LayersView({ imp }: { imp: Importer }) {
  const layers = useLayers(imp)
  return <Workspace imp={imp} layers={layers} key={layers.urlKey} />
}
function Workspace({ imp, layers }: { imp: Importer; layers: Layers }) {
  const g = usePlayground(layers)
  const [dialog, open] = useState('')
  useKeys(g)
  const pair = usePair(g)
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
          <PairButton pair={pair} />
          <IconButton icon={CircleHelp} label="Help & shortcuts" size={18} onClick={() => open('help')} />
          <span className="divider" />
          <button className="secondary" onClick={() => imp.setOpen(true)} aria-label="Import repo">
            <Plus size={16} />
            <span>Import repo</span>
          </button>
          <button
            className="secondary"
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
        {g.question ? (
          <Answer g={g} />
        ) : (
          <>
            {g.panel && <Sidebar g={g} />}
            <main>
              <MapMenu g={g} />
              <World g={g} />
              {g.mode === 'missions' && g.missions.active ? <MissionDock g={g} /> : <Prompt g={g} />}
              {g.mode === 'trace' && !g.question && <TraceDock g={g} />}
            </main>
          </>
        )}
      </div>
      {(layers.pending || layers.error) && (
        <button className="layer-status glass" onClick={layers.cancel}>
          {layers.pending ? 'Mapping ' + layers.pending + '…' : layers.error}{' '}
          <b>{layers.pending ? 'Cancel' : 'Dismiss'}</b>
        </button>
      )}
      {g.spot && <CodeView spot={g.spot} room={room} close={() => g.peek(null)} />}
      {imp.open && <ImportDialog imp={imp} />}
      {dialog === 'help' && <Help close={() => open('')} />}
      {dialog === 'share' && <Share g={g} close={() => open('')} />}
    </>
  )
}
function App() {
  const imp = useImport()
  return <LayersView key={imp.revision} imp={imp} />
}
createRoot(document.getElementById('root')!).render(<App />)
