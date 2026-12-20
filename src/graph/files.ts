import type { FileInfo, Part, Shape } from './types'
const languages: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'React',
  js: 'JavaScript',
  jsx: 'React',
  mjs: 'JavaScript',
  vue: 'Vue',
  svelte: 'Svelte',
  rb: 'Ruby',
  java: 'Java',
  rs: 'Rust',
  go: 'Go',
  py: 'Python',
  kt: 'Kotlin',
  php: 'PHP',
  cs: 'C#',
  swift: 'Swift',
  c: 'C',
  cpp: 'C++',
  scala: 'Scala',
  sql: 'SQL',
  ex: 'Elixir',
  dart: 'Dart',
  lua: 'Lua',
  sh: 'Shell',
}
export function language(f: string) {
  return languages[f.split('.').pop()!] ?? ''
}
export function usable(f: string) {
  return (
    language(f) &&
    !/(^|\/)(node_modules|vendor|dist|build|coverage|\.\w+|genproto|target|__\w+__|generated|tests?|fixtures)(\/|$)|\.pb\.|\.d\.ts|[._](test|spec|min)\.|_pb2|\.generated\./i.test(
      f,
    )
  )
}
const rank = (f: string) =>
  /(^|\/)(main|app|index|server|routes|service|startup|program|api)\./i.test(f)
    ? 0
    : /server|client|handler|routes|controller|service|module/i.test(f)
      ? 1
      : 2
function prefixOf(paths: string[]) {
  const bits = paths[0].split('/').slice(0, -1)
  let prefix = ''
  for (const bit of bits) {
    if (paths.every(f => f.startsWith(prefix + bit + '/'))) prefix += bit + '/'
    else break
  }
  return prefix
}
export function clusters(files: FileInfo[]) {
  const candidates = files.filter(f => usable(f.path))
  const relevant = candidates.filter(f => !/(^|\/)(docs?|examples?|benchmarks?|kustomize|scripts)\//i.test(f.path))
  const sorted = (relevant.length >= 3 ? relevant : candidates).sort(
    (a, b) => rank(a.path) - rank(b.path) || a.path.length - b.path.length,
  )
  if (!sorted.length)
    throw Error('No supported source files found. Choose a repository containing application code.')
  const prefix = prefixOf(sorted.map(f => f.path))
  const groups = new Map<string, FileInfo[]>()
  const relative = (path: string) =>
    path.slice(prefix.length).replace(/^(packages|apps|services|cmd|internal|src|lib|modules)\//, '')
  const atRoot = sorted.filter(f => !relative(f.path).includes('/')).length
  const split = atRoot >= sorted.length * 0.36 || sorted.length <= 3
  const stems = new Set(sorted.map(f => relative(f.path).replace(/\.[^.]+$/, '')))
  for (const f of sorted) {
    const key = relative(f.path).split('/')[0]
    const stem =
      /\./.test(key) && !split
        ? 'root'
        : key.replace(/\.[^.]+$/, '').replace(/_(unix|windows|other|linux|darwin)$/, '')
    const name = stems.has(stem.split('_')[0]) && stem.split('_')[0] ? stem.split('_')[0] : stem
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name)!.push(f)
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 24)
}
function shape(key: string, lang: string): Shape {
  const rules: [RegExp, Shape][] = [
    [/^cart|basket/, 'cart'],
    [/ads|advert|banner/, 'billboard'],
    [/frontend|client|browser|web|views|pages|^ui$|^app$|components|^react$/, 'terminal'],
    [/database|postgres|mysql|storage|^db$|persist|models|^sql$/, 'store'],
    [/cache|redis|memcache/, 'cache'],
    [/auth|account|payment|security/, 'vault'],
    [/agent|assistant|machine|^ai$|llm/, 'bot'],
    [/notify|mail|message/, 'mail'],
    [/api|server|gateway|http|main|^root$|checkout/, 'core'],
    [/queue|event|socket|network|grpc|transport/, 'antenna'],
    [/shipping|package|container/, 'box'],
    [/util|lib|worker|task|config|shared|compute/, 'chip'],
    [/catalog|search|engine|core/, 'tower'],
  ]
  return rules.find(([re]) => re.test(key.toLowerCase()))?.[1] ?? (lang === 'React' ? 'terminal' : 'stack')
}
export function component([key, files]: [string, FileInfo[]], i: number): Part {
  const lang = language(files[0].path),
    model = shape(key, lang)
  const kind = model === 'terminal' ? 'client' : model === 'store' || model === 'cache' ? 'data' : 'service'
  return {
    id: 'n' + i,
    name: key,
    kind,
    shape: model,
    language: lang,
    file: files[0].path,
    files: files.map(f => f.path),
    description:
      files.length +
      ' source file' +
      (files.length === 1 ? '' : 's') +
      ' grouped under ' +
      key +
      '. Entry candidate chosen by filename and directory depth. Component type inferred from paths.',
  }
}
