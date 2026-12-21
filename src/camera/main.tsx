import { createRoot } from 'react-dom/client'
import { useStudio } from './use-studio'
import { MediaTray } from './media-tray'
import { Viewfinder } from './viewfinder'
import { Welcome } from './welcome'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './base.css'
import './welcome.css'
import './finder.css'
import './panels.css'

function App() {
  const s = useStudio()
  return (
    <>
      {s.camera.video ? <Viewfinder s={s} /> : <Welcome camera={s.camera} />}
      {s.recorder.media && <MediaTray media={s.recorder.media} close={s.recorder.clear} />}
    </>
  )
}
if (
  [...new URLSearchParams(location.search).keys()].some(k =>
    ['lab', 'repo', 'node', 'mode', 'in', 'join', 'tour', 'from'].includes(k),
  )
)
  location.replace('/explorer.html' + location.search + location.hash)
else createRoot(document.getElementById('root')!).render(<App />)
