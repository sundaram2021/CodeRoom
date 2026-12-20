import { writeFileSync } from 'node:fs'
import { generate } from '../server/nebius'
import { parsePlan } from '../src/ai/program'
import { createParser } from '@openuidev/react-lang'
import { library } from '../src/ai/library'
import { boutique } from '../src/data/boutique'

const key = process.env.NEBIUS_OPENUI_API_KEY
if (!key) throw Error('Set NEBIUS_OPENUI_API_KEY for the integration test')
const nodes = boutique.nodes.map(({ id, name, language, kind, file }) => ({ id, name, language, kind, file }))
const edges = boutique.edges.map(({ from, to }): [string, string] => [from, to])
const question = 'Trace a request from Frontend to Payment'
const config = { NEBIUS_OPENUI_API_KEY: key, NEBIUS_MODEL: process.env.NEBIUS_MODEL }
let text = ''
for await (const chunk of generate(config, { question, selected: '', nodes, edges }, AbortSignal.timeout(45000))) {
  text += chunk
}
const plan = parsePlan(
  text,
  nodes.map(n => n.id),
  edges,
)
if (!plan.includes('TracePath("web", "payment")')) throw Error('No valid trace returned')
const result = createParser(library.toJSONSchema(), library.root).parse(plan)
if (result.meta.errors.length) throw Error('OpenUI validation failed')
console.log('Nebius produced a valid, interactive OpenUI path.')
// Save only the validated public example. The offline build never receives the key.
writeFileSync('.guide.json', JSON.stringify({ question, plan, sha: boutique.sha }))
