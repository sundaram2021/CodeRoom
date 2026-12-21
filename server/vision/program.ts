// Rebuild only this camera's two OpenUI components. Model expressions and actions never run.
const styles = ['natural', 'portrait', 'clay', 'toon', 'voxel', 'points']
function text(value: unknown, max: number) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= max &&
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>$\x60\\{}]|https?:|www\./iu.test(value)
  )
}
function look(args: string) {
  const parts: unknown[] = JSON.parse('[' + args + ']')
  const [label, style, ...levels] = parts
  if (!text(label, 32) || typeof style !== 'string' || !styles.includes(style)) return
  if (levels.length !== 3 || levels.some(n => typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 100))
    return
  return 'Look(' + parts.map(p => JSON.stringify(p)).join(', ') + ')'
}

export function validateProgram(source: unknown): string | undefined {
  if (typeof source !== 'string' || source.length > 2400) return
  const lines = source
    .trim()
    .replace(/^```[\w-]*\s*\n([\s\S]+)\n```$/, '$1')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
  if (lines.length < 2 || lines.length > 4) return
  const root = lines[0].match(/^root\s*=\s*Director\((.*),\s*\[([\w, ]+)\]\s*\)$/)
  if (!root) return
  try {
    const params: unknown[] = JSON.parse('[' + root[1] + ']')
    if (params.length !== 2 || !text(params[0], 128) || !text(params[1], 160)) return
    const refs = root[2].split(',').map(ref => ref.trim())
    if (new Set(refs).size !== refs.length || refs.length !== lines.length - 1) return
    const components = new Map<string, string>()
    for (const line of lines.slice(1)) {
      const pair = line.match(/^([a-zA-Z]\w{0,23})\s*=\s*Look\((.*)\)$/)
      if (!pair || pair[1] === 'root') return
      const component = look(pair[2])
      if (!component) return
      components.set(pair[1], component)
    }
    if (refs.some(k => !components.has(k))) return
    const names = ['a', 'b', 'c'].slice(0, refs.length)
    return [
      'root = Director(' +
        JSON.stringify(params[0]) +
        ', ' +
        JSON.stringify(params[1]) +
        ', [' +
        names.join(', ') +
        '])',
      ...refs.map((k, i) => names[i] + ' = ' + components.get(k)),
    ].join('\n')
  } catch {
    return
  }
}
