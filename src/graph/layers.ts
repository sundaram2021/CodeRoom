import { analyze } from './analyze'
import { usable, language } from './files'
import { calls, outline } from './outline'
import { incoming, outgoing } from './paths'
import type { Link, Part, Room, Shape } from './types'
import { readSource } from '../lib/source'

const basename = (path: string) => path.split('/').at(-1)!
export function codeFiles(room: Room, n: Part) {
  const paths = [...new Set([n.file, ...n.files])].filter(f => usable(f) && (!room.local || room.texts?.has(f)))
  return paths
    .filter(f => f === n.file || !f.endsWith('/genproto.sh'))
    .sort((a, b) => Number(b === n.file) - Number(a === n.file))
}
export async function fileRoom(parent: Room, n: Part, signal: AbortSignal): Promise<Room> {
  const paths = codeFiles(parent, n)
  if (!paths.length) throw Error('No indexed source files here.')
  const files = paths.slice(0, 20).map(path => ({ path, text: parent.texts?.get(path) }))
  const queue = files.slice()
  async function worker() {
    while (queue.length) {
      signal.throwIfAborted()
      const f = queue.shift()!
      try {
        f.text = await readSource(parent, f.path, signal)
      } catch {
        signal.throwIfAborted()
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker))
  signal.throwIfAborted()
  const data = analyze(
    files,
    { repo: parent.repo, sha: parent.sha, local: parent.local, branch: parent.branch },
    true,
  )
  const nodes = data.nodes.map(node => {
    const syms = outline(data.texts!.get(node.file) ?? '', node.file)
    const name = basename(node.file)
    const duplicates = files.filter(f => basename(f.path) === name).length > 1
    return {
      ...node,
      count: syms.length,
      name: duplicates ? node.file.split('/').slice(-2).join('/') : name,
      description: data.texts?.has(node.file)
        ? syms.length + ' declarations found. ' + outgoing(data, node.id).length + ' outgoing file references.'
        : 'Source unavailable. Open the file to retry.',
    }
  })
  return {
    ...data,
    nodes,
    parent: n.name,
    layer: 'files',
    fileCount: paths.length,
    note:
      data.texts!.size +
      ' files read. Showing ' +
      files.length +
      ' of ' +
      paths.length +
      ' source files. Connections come from imports, type names and Go symbols.',
  }
}
export function symbolRoom(parent: Room, n: Part, text: string): Room {
  const all = outline(text, n.file)
  if (!all.length) throw Error('No named declarations detected. Use the source preview instead.')
  const refs = calls(text, all)
  const degrees = new Map<number, number>()
  for (const { caller, target } of refs)
    for (const { line } of [caller, target]) degrees.set(line, (degrees.get(line) ?? 0) + 1)
  const score = (line: number) => degrees.get(line) ?? 0
  const symbols =
    all.length <= 24
      ? all
      : all
          .slice()
          .sort((a, b) => score(b.line) - score(a.line))
          .slice(0, 24)
          .sort((a, b) => a.line - b.line)
  const ids = new Set(symbols.map(s => s.line))
  const edges: Link[] = refs
    .filter(r => ids.has(r.target.line) && ids.has(r.caller.line))
    .slice(0, 72)
    .map(({ caller, target, line }) => ({
      from: 's' + caller.line,
      to: 's' + target.line,
      path: n.file,
      line,
      proof: 'Call · ' + target.name,
    }))
  const nodes: Part[] = symbols.map(s => {
    const id = 's' + s.line
    const shape: Shape = ['function', 'method'].includes(s.kind)
      ? edges.some(e => e.from === id)
        ? 'core'
        : 'chip'
      : 'tower'
    return {
      id,
      name: s.name,
      kind: 'service',
      shape,
      language: language(n.file),
      line: s.line,
      end: s.end,
      files: [n.file],
      file: n.file,
      description: s.kind + ' · lines ' + s.line + '–' + s.end,
    }
  })
  return {
    ...parent,
    layer: 'symbols',
    parent: basename(n.file),
    nodes,
    edges,
    fileCount: 1,
    texts: new Map([[n.file, text]]),
    note:
      'Showing ' +
      nodes.length +
      ' of ' +
      all.length +
      ' declarations in this file. Calls inferred by matching unique names in the file. Dynamic calls and overloads can be missed.',
  }
}
export function describe(r: Room, n: Part) {
  if (r.layer || n.at) return n.description
  const deps = outgoing(r, n.id).map(e => r.nodes.find(o => o.id === e.to)!.name)
  const callers = incoming(r, n.id).length
  const body = deps.length
    ? 'References ' +
      deps.slice(0, 3).join(', ') +
      (deps.length > 3 ? ' and ' + (deps.length - 3) + ' more' : '') +
      '. '
    : ''
  return (
    n.files.length +
    ' source file' +
    (n.files.length === 1 ? '' : 's') +
    '. ' +
    body +
    (callers
      ? callers + ' incoming reference' + (callers > 1 ? 's' : '') + '.'
      : 'Start at ' + basename(n.file) + '.')
  )
}
