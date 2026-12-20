import type { FileInfo, Part } from './types'
type Add = (to: string | undefined, proof: string) => void
const folder = (path: string) => path.slice(0, path.lastIndexOf('/') + 1)
function index(text: string) {
  return [...text.matchAll(/^(?:func\s+|type\s+)([a-zA-Z_]\w*)\b/gm)].map(m => m[1])
}
export function goSymbols(groups: [string, FileInfo[]][], nodes: Part[]) {
  const table = new Map<string, string>()
  const aliases = new Map<string, Map<string, string>>()
  const folders = new Set(groups.flatMap(([, files]) => files.map(f => folder(f.path))).filter(Boolean))
  groups.forEach(([, files], i) => {
    for (const { path, text } of files) {
      if (!text || !path.endsWith('.go')) continue
      const here = folder(path)
      for (const name of index(text)) {
        const key = here + name
        table.set(key, table.has(key) && table.get(key) !== nodes[i].id ? '' : nodes[i].id)
      }
      const imports = new Map<string, string>()
      for (const [, alias, ref] of text.matchAll(/^\s*(?:import\s+)?(?:(\w+)\s+)?"([\w./-]+)"/gm)) {
        const dir = [...folders].find(prefix => ref.endsWith('/' + prefix.slice(0, -1)))
        if (dir) imports.set(alias ?? ref.split('/').at(-1)!, dir)
      }
      aliases.set(path, imports)
    }
  })
  return (path: string, line: string, add: Add) => {
    if (!aliases.has(path)) return
    const code = line.replace(/"(?:[^"\\]|\\.)*"|\/\/.*$/g, '')
    for (const [, prefix, name] of code.matchAll(/\b(?:(\w+)\.)?(\w+)\s*[(\{]/g)) {
      const dir = prefix ? aliases.get(path)?.get(prefix) : folder(path)
      if (dir !== undefined) add(table.get(dir + name), 'Go symbol · ' + name)
    }
  }
}
