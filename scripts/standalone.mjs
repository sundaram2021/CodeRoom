import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'vite'
const read = path => readFileSync(path, 'utf8')
const guide = existsSync('.guide.json') ? JSON.parse(read('.guide.json')) : null
const out = await build({
  configFile: false,
  plugins: [(await import('@vitejs/plugin-react')).default()],
  define: { 'import.meta.env.ROOM_GUIDE': JSON.stringify(guide) },
  build: {
    write: false,
    assetsInlineLimit: 500000,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { input: 'explorer.html', output: { codeSplitting: false } },
  },
})
const assets = (Array.isArray(out) ? out[0] : out).output
const js = assets.filter(a => a.type === 'chunk')
if (js.length !== 1) throw Error('Expected an inlined JavaScript bundle')
const css = assets.find(a => a.fileName.endsWith('.css')).source
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('public/coderoom.svg')).toString('base64')
const html = assets
  .find(a => a.fileName === 'explorer.html')
  .source.replace(
    /<script type="module"[^>]+><\/script>/,
    () =>
      '<script type="module" src="data:text/javascript;base64,' +
      Buffer.from(js[0].code.replaceAll('/coderoom.svg', icon)).toString('base64') +
      '"></script>',
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replaceAll('/coderoom.svg', icon)
if (/(?:href|src)="(\.\/|\/)assets\//.test(html)) throw Error('Missing inline asset')
mkdirSync('standalone', { recursive: true })
writeFileSync('standalone/coderoom.html', html)
