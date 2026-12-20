import { relatedPaths, labelFiles } from './review-context'
import type { Room, FileInfo } from '../graph/types'
import { analyze } from '../graph/analyze'
import { usable } from '../graph/files'
import { githubRead } from './github-read'
import { impact } from '../graph/paths'

export type Change = {
  filename: string
  previous_filename?: string
  status: string
  additions: number
  deletions: number
  patch?: string
}
export type Review = {
  number: number
  title: string
  url: string
  before: Room
  after: Room
  files: Change[]
  total: number
  partial: boolean
}
export function parsePull(input: string) {
  const match = input
    .trim()
    .match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d{0,8})(?:[/?#].*)?$/i)
  if (!match || match[1].split('/').some(x => /^\.{1,2}$/.test(x))) return
  return { repo: match[1], number: Number(match[2]) }
}
export function changes(review: Review) {
  const edges = (r: Room) =>
    new Set(
      r.edges.map(e => {
        const file = (id: string) => r.nodes.find(n => n.id === id)!.file
        return file(e.from) + ' → ' + file(e.to)
      }),
    )
  const a = edges(review.before),
    b = edges(review.after)
  const subtract = (x: Set<string>, y: Set<string>) => [...x].filter(e => !y.has(e))
  const risks = (room: Room, old: boolean) => {
    const affected = room.nodes
      .filter(n => review.files.some(f => (old ? f.previous_filename || f.filename : f.filename) === n.file))
      .map(n => n.id)
    return impact(room, affected)
      .filter(id => !affected.includes(id))
      .map(id => room.nodes.find(n => n.id === id)!.file)
  }
  return {
    added: subtract(b, a),
    removed: subtract(a, b),
    callers: [...new Set([...risks(review.before, true), ...risks(review.after, false)])],
  }
}
export async function reviewRoom(
  pull: { repo: string; number: number },
  progress: (message: string) => void,
  stop: AbortSignal,
) {
  const { repo, number } = pull
  const signal = AbortSignal.any([stop, AbortSignal.timeout(75000)])
  async function get(path: string) {
    const r = await githubRead('https://api.github.com/repos/' + repo + '/' + path, signal)
    if (!r.ok)
      throw Error(
        r.status === 403 || r.status === 429
          ? 'GitHub rate limit reached. Retry later.'
          : 'Could not read public pull request (' + r.status + '). Check its URL.',
      )
    return r.json()
  }
  progress('Reading pull request…')
  const pr = await get('pulls/' + number)
  const compared = await get('compare/' + pr.base.sha + '...' + pr.head.sha + '?per_page=1')
  const base = compared.merge_base_commit.sha,
    head = pr.head.sha
  const files: Change[] = (compared.files ?? [])
    .slice(0, 100)
    .map((f: Change) => ({ ...f, patch: f.patch?.slice(0, 36000) }))
  if (!files.length) throw Error('No file changes available in this comparison.')
  progress('Finding related files…')
  const tree = await get('git/trees/' + head + '?recursive=1')
  const related = relatedPaths(files, tree.tree)
  const sorted = files.slice().sort((a, b) => Number(!!usable(b.filename)) - Number(!!usable(a.filename)))
  const count = pr.changed_files ?? files.length
  let partial = tree.truncated || files.length < count || files.length > 24
  let seen = 0
  async function side(sha: string, before: boolean) {
    const paths = sorted
      .filter(f => f.status !== (before ? 'added' : 'removed'))
      .map(f => (before ? f.previous_filename || f.filename : f.filename))
    const list: FileInfo[] = [...new Set([...paths, ...related.slice(0, Math.max(0, 14 - paths.length))])]
      .slice(0, 24)
      .map(path => ({ path }))
    const queue = list.filter(f => usable(f.path))
    async function read() {
      while (queue.length) {
        const f = queue.shift()!
        try {
          const path = f.path.split('/').map(encodeURIComponent).join('/')
          const r = await githubRead('https://raw.githubusercontent.com/' + repo + '/' + sha + '/' + path, signal)
          if (r.ok && Number(r.headers.get('content-length')) < 500000) f.text = (await r.text()).slice(0, 80000)
          else partial = true
        } catch {
          signal.throwIfAborted()
          partial = true
        }
        progress('Comparing snapshots · ' + ++seen + ' files checked')
      }
    }
    await Promise.all(Array.from({ length: 4 }, read))
    const room = analyze(list, { repo, sha, branch: before ? 'Merge base' : 'PR #' + number }, true)
    labelFiles(room, paths)
    room.layer = 'files'
    room.parent = room.branch
    room.note = 'Changed files and nearby sources, up to 24 per revision. Static links may be incomplete.'
    return room
  }
  const [before, after] = await Promise.all([side(base, true), side(head, false)])
  if (!after.nodes.length && !before.nodes.length) throw Error('No accessible files in either revision.')
  const review: Review = {
    before,
    after,
    number,
    files,
    title: pr.title,
    total: count,
    url: 'https://github.com/' + repo + '/pull/' + number,
    partial,
  }
  return { ...(after.nodes.length ? after : before), review }
}
