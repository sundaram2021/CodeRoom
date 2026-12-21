import { Download, Share2 } from 'lucide-react'
import { useState } from 'react'
import { type Capture, canShare, download, share } from '../capture'
import { Dialog } from './dialog'
export function MediaTray({ media, close }: { media: Capture; close: () => void }) {
  const [error, setError] = useState(false)
  return (
    <Dialog title={media.kind === 'photo' ? 'Photo preview' : 'Video preview'} close={close} kind="media-tray">
      {media.kind === 'photo' ? (
        <img src={media.url} alt="Captured 3D view" />
      ) : (
        <video src={media.url} controls playsInline />
      )}
      <p className="fine">
        {(media.blob.size / 1048576).toFixed(2)} MB · {media.name.split('.').pop()?.toUpperCase()} · Download
        before closing to keep this capture.
      </p>
      {error && <p role="alert">Sharing failed. Try downloading instead.</p>}
      <div className="media-row">
        <button className="action" onClick={() => download(media)}>
          <Download />
          Download
        </button>
        {canShare(media) && (
          <button className="round" aria-label="Share" onClick={() => share(media).catch(() => setError(true))}>
            <Share2 />
          </button>
        )}
        <button className="plain" onClick={close}>
          Done
        </button>
      </div>
    </Dialog>
  )
}
