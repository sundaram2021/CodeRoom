import { InspectUI } from '../studio/inspect'
import { useEffect, useMemo, useRef, Component, type ReactNode } from 'react'
import { Renderer } from '@openuidev/react-lang'
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react'
import { library } from './library'
import type { Game } from '../hooks/use-playground'
import { Controls } from './controls'
import { World } from '../components/world'
import { compile } from '../studio/composer'
import { useDesign } from '../studio/use-design'
import { studioLibrary } from '../studio/library'
import { Blueprint } from '../studio/use-lab'
import { sourceTools } from '../studio/evidence'
import type { Design } from '../studio/blueprint'

function Program({ g, design }: { g: Game; design: Design }) {
  const provider = useMemo(() => {
    const op = new AbortController()
    return { op, tools: sourceTools(g.room, design, op.signal) }
  }, [g.room, design.mode, design.ids.join('.')])
  useEffect(() => () => provider.op.abort(), [provider])
  return (
    <Blueprint.Provider value={design}>
      <Renderer
        library={studioLibrary}
        response={compile(design)}
        toolProvider={provider.tools}
        publishObservability={false}
      />
    </Blueprint.Provider>
  )
}
class Boundary extends Component<{ children: ReactNode; close: () => void }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    if (this.state.error)
      return (
        <div className="modal">
          <p>Could not display this workspace. Your repository is still open.</p>
          <button className="secondary" onClick={this.props.close}>
            Return to map
          </button>
        </div>
      )
    return this.props.children
  }
}
function Response({ g, prior }: { g: Game; prior: { current: Design | undefined } }) {
  const { data, state, reason, locked, retry, pending, apply } = useDesign(g, prior.current)
  useEffect(() => {
    if (data.design) prior.current = data.design
  }, [data.design])
  const close = () => {
    g.ask('')
    if (innerWidth < 800) g.show(false)
  }
  return (
    <div className="answer">
      <div className="studio-bar">
        <button className="secondary" aria-label="Back to map" onClick={close}>
          <ArrowLeft size={15} />
          Map
        </button>
        <Sparkles size={15} />
        <span className="elide">{g.room.review ? 'Review #' + g.room.review.number : g.question}</span>
        <span role="status" className="mono">
          {state}
        </span>
        {data.design && <InspectUI design={data.design} />}
        {pending && (
          <button className="link" onClick={apply}>
            Apply AI update
          </button>
        )}
        {reason && (
          <span className="mono problem" title={reason}>
            {reason}
          </span>
        )}
        {reason && !g.room.local && location.protocol !== 'file:' && (
          <button className="link" onClick={retry}>
            <RotateCcw size={12} />
            Retry AI
          </button>
        )}
      </div>
      <div
        className="studio-host"
        onPointerDownCapture={() => (locked.current = true)}
        onKeyDownCapture={() => (locked.current = true)}
      >
        <Boundary close={close}>
          <Controls.Provider value={g}>
            {data.design ? (
              <Program
                g={g}
                design={data.design}
                key={[data.design.mode, ...data.design.ids, data.design.fault, data.design.rate].join('.')}
              />
            ) : (
              <>
                <aside className="side">
                  <div className="side-scroll">
                    <Renderer library={library} response={data.board!} />
                  </div>
                </aside>
                <main>
                  <World g={g} />
                </main>
              </>
            )}
          </Controls.Provider>
        </Boundary>
      </div>
    </div>
  )
}
export function Answer({ g }: { g: Game }) {
  const prior = useRef<Design | undefined>(undefined)
  return <Response key={g.question} g={g} prior={prior} />
}
