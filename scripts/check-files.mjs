import { readdirSync, readFileSync } from 'node:fs'
const files = readdirSync('.', { recursive: true, withFileTypes: true })
for (const f of files) {
  const path = f.parentPath + '/' + f.name
  if (!f.isFile() || /node_modules|\.git\/|test-results|dist\/|playwright-report/.test(path)) continue
  if (!/\.(?:[cm]?[jt]sx?|css|html|ya?ml)$/.test(f.name)) continue
  const lines = readFileSync(path, 'utf8').trimEnd().split('\n').length
  if (lines > 200 || !/^([a-z0-9-]+\.)+[a-z]+$/.test(f.name)) {
    console.error(path, lines, 'lines. Use lowercase kebab-case and a maximum of 200 lines.')
    process.exitCode = 1
  }
}
