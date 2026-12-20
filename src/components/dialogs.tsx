import { useRef, useEffect, type ReactNode, useState } from 'react'
import { X, FolderOpen, ArrowRight, LoaderCircle, Link, Check, Boxes, GitBranch } from 'lucide-react'
import type { Importer } from '../hooks/use-import'
import type { Game } from '../hooks/use-playground'
import { GithubMark } from './symbol'
import { IconButton } from './icon-button'
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={e => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="bar">
          <h2>{title}</h2>
          <IconButton icon={X} label="Close" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function ImportDialog({ imp }: { imp: Importer }) {
  const ref = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  return (
    <Modal title="Open a repository" close={imp.close}>
      <p>Paste a public GitHub repo or pull request URL, or open a folder.</p>
      <form
        onSubmit={e => {
          e.preventDefault()
          void imp.run(url)
        }}
      >
        <label className="filter">
          <GithubMark />
          <input
            value={url}
            required
            autoFocus
            disabled={!!imp.progress}
            onChange={e => setUrl(e.target.value)}
            placeholder="GitHub repository or PR URL"
            aria-label="Public repository"
          />
        </label>
        <button className="primary wide" disabled={!!imp.progress}>
          {imp.progress ? (
            <>
              <LoaderCircle className="spin" size={16} />
              {imp.progress}
            </>
          ) : (
            <>
              {url.includes('/pull/') ? 'Review changes' : 'Build room'} <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
      {imp.error && (
        <p className="notice" role="alert">
          {imp.error}
        </p>
      )}
      <input
        ref={ref}
        type="file"
        {...{ webkitdirectory: '' }}
        hidden
        multiple
        onChange={e => {
          if (e.target.files?.length) void imp.run(Array.from(e.target.files))
          e.target.value = ''
        }}
      />
      <button className="wide secondary" disabled={!!imp.progress} onClick={() => ref.current?.click()}>
        <FolderOpen size={17} />
        Open local folder
      </button>
      <small>Local files stay in your browser. AI requests are disabled for local folders.</small>
      <h4>Explore a repository</h4>
      <button className="row widget" onClick={imp.reset}>
        <Boxes size={18} />
        GoogleCloudPlatform / microservices-demo
      </button>
      <button
        className="row widget"
        disabled={!!imp.progress}
        onClick={() => imp.run('https://github.com/GoogleCloudPlatform/microservices-demo/pull/3592')}
      >
        <GitBranch size={16} />
        Review PR #3592 · Retry cart cleanup
      </button>
      {['CodeRoom', 'distributed-cache'].map(repo => (
        <button
          key={repo}
          className="row widget"
          disabled={!!imp.progress}
          onClick={() => imp.run('sundaram2021/' + repo)}
        >
          <GithubMark />
          sundaram2021 / {repo}
        </button>
      ))}
    </Modal>
  )
}
export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Explore your room" close={close}>
      <p>
        Tap the arrow on a suggested question to try it. Select a component for new questions, or open More ideas.
        Browse lists the code in this map. Tools opens traces, simulations and missions.
      </p>
      <p>
        Enter a component to map files, then open a file to map its functions. Code lens shows the lines behind a
        connection.
      </p>
      {[
        'Orbit|Drag background',
        'Move component|Drag model with mouse',
        'Pan|Shift + drag or right drag',
        'Zoom|Scroll or pinch',
        'Focus component search|/',
        'Ask CodeRoom|Ctrl or ⌘ + K',
        'Rotate left or right|← or →',
        'Show labels|L',
        'Reset camera|R',
        'Go back|Esc',
      ].map(s => {
        const [a, b] = s.split('|')
        return (
          <div key={s} className="shortcut">
            {a}
            <kbd>{b}</kbd>
          </div>
        )
      })}
      <p>
        When Nebius is configured, questions about public rooms send the prompt, filenames, component names,
        declaration names and links to the model. Source bodies stay in the browser.
      </p>
    </Modal>
  )
}
export function Share({ close, g }: { close: () => void; g: Game }) {
  const [copied, set] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const url = g.share()
  return (
    <Modal title="Share this view" close={close}>
      <p>Send the repository snapshot, selection and experiment settings. AI questions stay private.</p>
      <label className="filter">
        <GitBranch size={17} />
        <input ref={ref} readOnly value={url} onFocus={e => e.target.select()} />
      </label>
      <button
        className="primary wide"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            set(true)
          } catch {
            ref.current?.select()
          }
        }}
      >
        {copied ? (
          <>
            <Check size={17} />
            Copied
          </>
        ) : (
          <>
            <Link size={17} />
            Copy link
          </>
        )}
      </button>
      {['localhost', '127.0.0.1'].includes(location.hostname) && (
        <small>Local link. Recipients need CodeRoom running at this address.</small>
      )}
    </Modal>
  )
}
