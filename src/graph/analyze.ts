import { importedCalls } from './references'
import { goSymbols } from './go-symbols'
import { clusters, component } from './files'
import type { FileInfo, Link, Room } from './types'
function resolve(path: string) {
  const out: string[] = []
  for (const p of path.split('/')) {
    if (p === '..') out.pop()
    else if (p && p !== '.') out.push(p)
  }
  return out.join('/')
}
const canonical = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '')
const clean = (s: string) => s.replace(/\.[a-z]{1,5}$/i, '')
export function analyze(
  files: FileInfo[],
  info: Pick<Room, 'repo' | 'sha' | 'branch' | 'local'>,
  byFile = false,
): Room {
  const groups: [string, FileInfo[]][] = byFile
    ? files.map(f => [f.path.split('/').at(-1)!, [f]])
    : clusters(files)
  const nodes = groups.map(component)
  const owners = new Map(nodes.flatMap(n => n.files.map(f => [clean(f), n.id] as const)))
  const names = new Map(nodes.map(n => [canonical(n.name), n.id]))
  const classes = new Map<string, string>()
  if (byFile)
    for (const [index, n] of nodes.entries()) {
      names.set(canonical(clean(n.name)), n.id)
      if (/(?:^|\/)(main|startup|server|program|[^/]+_server)\./i.test(n.file)) {
        const parent = n.file
          .split('/')
          .slice(0, -1)
          .reverse()
          .find(s => /service$/i.test(s))
        if (parent && !names.has(canonical(parent))) names.set(canonical(parent), n.id)
      }
      for (const [, c] of (groups[index][1][0].text ?? '').matchAll(
        /(?:^|\s)(?:class|interface|struct)\s+(\w+)/gm,
      ))
        classes.set(c, classes.has(c) ? '' : n.id)
    }
  const symbols = goSymbols(groups, nodes)
  const calls = importedCalls(groups, nodes)
  const links = new Map<string, Link>()
  const read = new Set<string>()
  function match(ref: string, path: string) {
    if (path.endsWith('.go') && byFile) return
    const base = ref.startsWith('.') ? resolve(path.slice(0, path.lastIndexOf('/') + 1) + ref) : ref
    const exact = owners.get(clean(base)) ?? owners.get(base + '/index') ?? owners.get(base + '/__init__')
    if (exact) return exact
    if (ref.startsWith('.')) return
    if (path.endsWith('.go') && !ref.includes('/')) return
    if (!ref.includes('/') && /\.(js|ts|tsx|jsx|mjs)$/.test(path)) return
    const parts = base.split(/[/.]/).filter(Boolean)
    if (path.endsWith('.go')) return names.get(canonical(parts.at(-1) ?? ''))
    return parts
      .map(p => names.get(canonical(p)))
      .reverse()
      .find(Boolean)
  }
  groups.forEach(([, group], i) => {
    const from = nodes[i].id
    for (const { path, text } of group) {
      if (!text) continue
      read.add(path)
      let goBlock = false
      text.split('\n').forEach((line, j) => {
        if (/^\s*(\/\/|#|\*)/.test(line)) return
        if (/\.tsx?$/.test(path) && /^\s*(?:import|export)\s+type\b/.test(line)) return
        if (path.endsWith('.go') && /^\s*import\s*\(/.test(line)) goBlock = true
        if (/^\s*\)/.test(line)) goBlock = false
        function add(to: string | undefined, proof: string) {
          if (!to || to === from) return
          const prior = links.get(from + '>' + to)
          if (prior && (!/^(Call|Render|Go symbol)/.test(proof) || !prior.proof.startsWith('Import'))) return
          links.set(from + '>' + to, { from, to, path, line: j + 1, proof })
        }
        symbols(path, line, add)
        calls(path, line, add)
        if (byFile && /\.(?:cs|java|kt)$/.test(path))
          for (const [word] of line.matchAll(/\b[A-Z]\w*\b/g)) add(classes.get(word), 'Type reference · ' + word)
        if (
          !path.endsWith('.sh') &&
          (goBlock || /\b(import|from|require|export|using|use|mod|include)\b/.test(line))
        ) {
          const refs = [...line.matchAll(/["']([@\w.\-/]+)["']/g)].map(m => m[1])
          const bare = line.match(/^\s*(?:pub )?(?:import|from|using|use|mod)\s+([.\w:]+)/)
          if (bare) refs.push(bare[1].replaceAll('::', '/'))
          for (const ref of refs) add(match(ref, path), 'Import · ' + ref.slice(0, 96))
        }
        for (const [, key] of line.matchAll(/\b([A-Z0-9_]+)_(?:ADDR|HOST|URL|ENDPOINT)\b/g))
          add(
            names.get(canonical(key)) ?? names.get(canonical(key.replace(/_SERVICE$/, ''))),
            'Service reference · ' + key,
          )
      })
    }
  })
  const texts = new Map(files.filter(f => f.text !== undefined).map(f => [f.path, f.text!]))
  return {
    ...info,
    texts,
    nodes,
    edges: [...links.values()].slice(0, 72),
    fileCount: files.length,
    note:
      read.size +
      ' files sampled across ' +
      nodes.length +
      ' groups. Links inferred from calls, imports, Go symbols and service references. Up to 24 groups and 72 links. Static analysis may miss dynamic calls.',
  }
}
export function samples(files: FileInfo[], max: number) {
  const groups = clusters(files)
  const out: FileInfo[] = []
  for (let i = 0; i < max && out.length < max; i++) {
    for (const [, group] of groups) {
      if (group[i] && (group[i].size ?? 0) < 200000 && out.length < max) out.push(group[i])
    }
  }
  return out
}
