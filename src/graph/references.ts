import type { FileInfo, Part } from './types'
type Binding = { to: string; name: string; namespace: boolean }
const strip = (s: string) => s.replace(/\.(?:[cm]?[jt]sx?|py)$/, '')
function resolve(path: string, ref: string) {
  const parts = ref.startsWith('.') ? path.split('/').slice(0, -1) : []
  for (const p of ref.replace(/^[@~]\//, 'src/').split('/')) {
    if (p === '..') parts.pop()
    else if (p && p !== '.') parts.push(p)
  }
  return strip(parts.join('/'))
}
// Only link a call when its imported name can be resolved to a file in this snapshot.
export function importedCalls(groups: [string, FileInfo[]][], nodes: Part[]) {
  const owners = new Map<string, string>()
  for (const n of nodes) for (const f of n.files) owners.set(strip(f), n.id)
  const bindings = new Map<string, Map<string, Binding>>()
  for (const [, files] of groups)
    for (const { path, text } of files) {
      if (!text || !/\.(?:[cm]?[jt]sx?|py)$/.test(path)) continue
      const table = new Map<string, Binding>()
      function track(ref: string, list: string, python = false) {
        const key = resolve(path, ref)
        const to = owners.get(key) ?? owners.get(key + '/index') ?? owners.get(key + '/__init__')
        if (!to) return
        for (const item of list.split(',')) {
          const [name, as] = item
            .replace(/[{}\n]/g, ' ')
            .trim()
            .split(/\s+(?:as\s+)?|:\s*/)
          if (!name || name === 'type' || !/^(\*|[\w$]+)$/.test(name)) continue
          const local = as || name
          table.set(local, { to, name: name === '*' ? local : name, namespace: !python && name === '*' })
        }
      }
      for (const [, list, ref] of text.matchAll(
        /^\s*import\s+(?!type\s)([^;'"()]{1,1400}?)\s+from\s*['"]([^'"]+)['"]/gm,
      ))
        track(ref, list)
      for (const [, list, ref] of text.matchAll(
        /(?:const|let|var)\s+(\{[^}]{1,800}\}|\w+)\s*=\s*require\(['"]([^'"]+)['"]\)/g,
      ))
        track(ref, list.startsWith('{') ? list : '* as ' + list)
      if (path.endsWith('.py'))
        for (const [, mod, list] of text.matchAll(/^\s*from\s+([\w.]+)\s+import\s+([^\n]+)/gm)) {
          const dots = mod.match(/^\.+/)?.[0].length ?? 0
          track((dots ? './' + '../'.repeat(dots - 1) : '') + mod.slice(dots).replaceAll('.', '/'), list, true)
        }
      if (table.size) bindings.set(path, table)
    }
  return (path: string, line: string, add: (to: string, proof: string) => void) => {
    const table = bindings.get(path)
    if (!table) return
    const code = line.replace(/(["'\x60])(?:\\.|(?!\1).)*\1|\/\/.*$/g, '')
    for (const [, name, member] of code.matchAll(/(?<![\w$.])([\w$]+)(?:\.([\w$]+))?\s*\(/g)) {
      const b = table.get(name)
      if (b && (!b.namespace || member)) add(b.to, 'Call · ' + (member ? b.name + '.' + member : b.name))
    }
    for (const [, name] of code.matchAll(/<([A-Z]\w*)[\s/>]/g)) {
      const b = table.get(name)
      if (b) add(b.to, 'Render · ' + b.name)
    }
  }
}
