export type SymbolRef = { name: string; line: number; end: number; kind: string }
const keywords =
  /^(if|for|while|switch|catch|return|throw|else|new|function|except|match|super|with|case|await|using|do|try|finally)$/
const modifiers =
  /^(?:(?:export|default|abstract|public|internal|private|protected|final|static|async|override|open|suspend|virtual|sealed|inline|unsafe|pub(?:\(crate\))?)\s+)+/
function declaration(raw: string) {
  const line = raw.trim().replace(modifiers, '')
  const type = line.match(/^(class|interface|struct|enum|trait|type|record)\s+(\w+)/)
  if (type) return [type[2], type[1]]
  const normal = line.match(/^(?:func\s+(?:\([^)]+\)\s*)?|(?:function\s*\*?|def|fn|fun)\s+)([$\w]+)/)
  const arrow = line.match(
    /^(?:const|let|var)\s+([$\w]+)\s*=\s*(?:async\s+)?(?:function\b|(?:<[^>]+>)?\s*\([^)]*\)\s*(?::[^=]+)?=>|\w+\s*=>)/,
  )
  const common = line.match(/^(?:module\.)?exports(?:\.\w+)?\s*=\s*(?:async )?function\s+(\w+)/)
  const named = normal ?? arrow ?? common
  if (named) return [named[1], 'function']
  if (/^(?:if|while|for|return|throw|new|await|yield)\s/.test(line)) return
  const method = line.match(/^(?:[\w.<>?[\],]+\s+)?(\w+)\s*\([^;{}]*\)\s*(?::\s*[^={]+|throws [\w.]+)?\s*\{/)
  if (method && !keywords.test(method[1])) return [method[1], 'method']
}
export function outline(text: string, path: string) {
  const lines = text.split('\n')
  const result: SymbolRef[] = []
  const indentBased = /\.(py|rb)$/.test(path)
  const stack: { symbol: SymbolRef; depth: number; indent: number; opened: boolean }[] = []
  let depth = 0
  let block = false
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].slice(0, 1800)
    if (block) {
      if (raw.includes('*/')) block = false
      continue
    }
    if (/^\s*\/\*/.test(raw) && !raw.includes('*/')) block = true
    if (block || /^\s*(?:\/\/|#|\*|$)/.test(raw)) continue
    const code = raw.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`|\/\/.*$/g, ' ')
    const indent = raw.search(/\S/)
    const match = declaration(
      /\.(cs|java|cpp|c)$/.test(path) && /^\s*\{/.test(lines[i + 1] ?? '') ? code + ' {' : code,
    )
    while (stack.length) {
      const top = stack.at(-1)!
      if (indentBased ? indent > top.indent : top.opened || !match || depth > top.depth) break
      stack.pop()!.symbol.end = i
    }
    if (match && result.length < 400) {
      const symbol = { name: match[0], kind: match[1], line: i + 1, end: lines.length }
      stack.push({ symbol, depth, indent, opened: false })
      result.push(symbol)
    }
    if (indentBased) continue
    for (const char of code) {
      if (char === '{') {
        if (stack.length) stack.at(-1)!.opened = true
        depth++
      }
      if (char === '}') depth = Math.max(0, depth - 1)
    }
    while (stack.length) {
      const top = stack.at(-1)!
      if (depth > top.depth || (!top.opened && !code.trimEnd().endsWith(';'))) break
      stack.pop()!.symbol.end = i + 1
    }
  }
  return result
}
export function uniqueSymbols(symbols: SymbolRef[]) {
  const names = new Map<string, SymbolRef | undefined>()
  for (const s of symbols) names.set(s.name, names.has(s.name) ? undefined : s)
  return names
}
export function calls(text: string, symbols: SymbolRef[]) {
  const names = uniqueSymbols(symbols)
  const edges = new Map<string, { caller: SymbolRef; target: SymbolRef; line: number }>()
  const stack: SymbolRef[] = []
  let index = 0
  text.split('\n').forEach((raw, i) => {
    const line = i + 1
    while (stack.length && stack.at(-1)!.end < line) stack.pop()
    if (symbols[index]?.line === line) stack.push(symbols[index++])
    const caller = stack.at(-1)
    if (!caller || /^\s*(?:#|\/\/|\*|\/\*)/.test(raw)) return
    const code = raw.slice(0, 1800).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`|\/\/.*$/g, ' ')
    for (const [, name] of code.matchAll(/\b(\w+)\s*\(/g)) {
      const target = names.get(name)
      if (!target || target === caller) continue
      const key = caller.line + '>' + target.line
      if (!edges.has(key)) edges.set(key, { caller, target, line })
    }
  })
  return [...edges.values()]
}
