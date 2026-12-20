import { githubRead } from './github-read'
import { analyze, samples } from '../graph/analyze'
import { usable } from '../graph/files'
import type { FileInfo, Progress } from '../graph/types'
export function parseRepo(value: string) {
  const name = value
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\/$/, '')
    .replace(/\.git$/, '')
  if (!/^[\w-]{1,100}\/[\w.-]{1,100}$/.test(name) || name.endsWith('/..') || name.endsWith('/.'))
    throw Error('Enter owner/repository or a GitHub repository URL.')
  return name
}
async function api(path: string, signal: AbortSignal) {
  const r = await githubRead('https://api.github.com/repos/' + path, signal)
  if (!r.ok)
    throw Error(
      r.status === 404
        ? 'Repository not found. Check the URL or import a local folder.'
        : r.status === 403 || r.status === 429
          ? 'GitHub rate limit reached. Try a local folder.'
          : 'GitHub returned ' + r.status + '. Try again.',
    )
  return r.json()
}
export async function fromGithub(value: string, progress: Progress, abort: AbortSignal, pin?: string) {
  const repo = parseRepo(value)
  const signal = AbortSignal.any([abort, AbortSignal.timeout(60000)])
  progress('Reading repository metadata…')
  const meta = await api(repo, signal)
  const branch = meta.default_branch
  const sha =
    pin && /^[a-f\d]{40}$/.test(pin)
      ? pin
      : (await api(repo + '/commits/' + encodeURIComponent(branch), signal)).sha
  progress('Indexing source files…')
  const data = await api(repo + '/git/trees/' + sha + '?recursive=1', signal)
  const files: FileInfo[] = data.tree.filter(
    (f: { type: string; path: string }) => f.type === 'blob' && usable(f.path),
  )
  const batch = samples(files, 42)
  let completed = 0
  async function worker() {
    while (batch.length) {
      const f = batch.shift()!
      const path = f.path.split('/').map(encodeURIComponent).join('/')
      try {
        const resp = await githubRead('https://raw.githubusercontent.com/' + repo + '/' + sha + '/' + path, signal)
        if (resp.ok) f.text = (await resp.text()).slice(0, 80000)
      } catch {
        signal.throwIfAborted()
      }
      progress('Tracing dependencies · ' + ++completed + ' files checked')
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  signal.throwIfAborted()
  const read = files.filter(f => f.text !== undefined).length
  if (completed && !read) throw Error('GitHub source reads failed. Retry or open a local copy.')
  const room = analyze(files, { repo, sha, branch })
  if (read < completed) room.note += ' ' + (completed - read) + ' source files could not be read.'
  if (data.truncated) room.note += ' GitHub truncated the file tree.'
  return room
}
export async function fromFolder(list: File[], progress: Progress, signal: AbortSignal) {
  const root = list[0].webkitRelativePath.split('/')[0]
  const map = new Map(list.map(f => [f.webkitRelativePath.slice(root.length + 1), f]))
  const files: FileInfo[] = [...map].filter(([p]) => usable(p)).map(([path, f]) => ({ path, size: f.size }))
  progress('Reading files locally…')
  const batch = samples(files, 200)
  for (const f of batch) {
    signal.throwIfAborted()
    f.text = await map.get(f.path)!.slice(0, 80000).text()
  }
  return analyze(files, { repo: root, branch: 'Local', sha: '', local: true })
}
