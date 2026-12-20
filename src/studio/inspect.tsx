import { useState } from 'react'
import { Braces } from 'lucide-react'
import { Modal } from '../components/dialogs'
import { compile } from './composer'
import type { Design } from './blueprint'

export function InspectUI({ design }: { design: Design }) {
  const [open, show] = useState(false)
  return (
    <>
      <button
        className="icon"
        aria-label="Inspect OpenUI"
        title="View the OpenUI program"
        onClick={() => show(true)}
      >
        <Braces size={16} />
      </button>
      {open && (
        <Modal title="Inside this workspace" close={() => show(false)}>
          <p>
            This is the OpenUI Lang program after graph validation and local state bindings. Change a control to
            update the scene and source query without asking the model again.
          </p>
          <pre className="patch large">{compile(design)}</pre>
        </Modal>
      )}
    </>
  )
}
