import { useState } from 'react'
import { Users } from 'lucide-react'
import { Modal } from '../components/dialogs'
import type { Pair } from './use-pair'
export function PairButton({ pair: p }: { pair: Pair }) {
  const [copied, copy] = useState('')
  return (
    <>
      <button
        aria-label="Pair exploration"
        className={'secondary pair' + (p.live ? ' active' : '')}
        disabled={!p.available}
        title={p.available ? 'Explore together' : 'Pairing is available on hosted public maps'}
        onClick={() => p.show(true)}
      >
        <Users size={16} />
        <span>{p.live ? (p.paused ? 'Paused' : p.status ? 'Retrying' : 'Live') : 'Pair'}</span>
      </button>
      {p.open && p.available && (
        <Modal title="Explore together" close={() => p.show(false)}>
          <p>
            Share this public map for up to 15 minutes. Anyone with the link can control selections, trace steps
            and simulated failures. Share it privately.
          </p>
          <small>
            Only map controls are stored temporarily. AI questions and missions pause sync. Entering another map
            leaves the session.
          </small>
          {p.output && (
            <>
              <input
                className="filter wide"
                aria-label="Pairing output"
                readOnly
                value={p.output}
                onFocus={e => e.target.select()}
              />
              <button
                className="primary wide"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(p.output)
                    copy(p.output)
                  } catch {
                    document.querySelector<HTMLInputElement>('input[aria-label="Pairing output"]')?.select()
                  }
                }}
              >
                {copied === p.output ? 'Copied' : 'Copy invite link'}
              </button>
            </>
          )}
          {p.live ? (
            <>
              <button className="secondary wide" onClick={() => p.show(false)}>
                Continue exploring
              </button>
              <button className="link wide" onClick={p.stop}>
                {p.output ? 'End session' : 'Leave session'}
              </button>
            </>
          ) : (
            <>
              {p.paused ? (
                <p>Return to the map to start pairing.</p>
              ) : (
                <button className="primary wide" disabled={p.busy} onClick={p.run}>
                  {p.busy ? 'Connecting…' : p.invite ? 'Join session' : 'Create invitation'}
                </button>
              )}
            </>
          )}
          {p.status && <small role="status">{p.status}</small>}
        </Modal>
      )}
    </>
  )
}
