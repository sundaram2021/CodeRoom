import { writeFileSync } from 'node:fs'
import { generate } from '../server/nebius'
import { compose, compile } from '../src/studio/composer'
import { createParser } from '@openuidev/react-lang'
import { studioLibrary } from '../src/studio/library'
import { boutique } from '../src/data/boutique'
const key = process.env.NEBIUS_OPENUI_API_KEY
if (!key) throw Error('Set NEBIUS_OPENUI_API_KEY for the integration test')
const nodes = boutique.nodes.map(({ id, name, language, kind, file, description }) => ({
  id,
  name,
  language,
  kind,
  file,
  role: description,
}))
const edges = boutique.edges.map(({ from, to }): [string, string] => [from, to])
const question = 'Run the checkout lab and explain PlaceOrder'
const config = { NEBIUS_OPENUI_API_KEY: key, NEBIUS_MODEL: process.env.NEBIUS_MODEL }
const input = {
  question,
  selected: '',
  nodes,
  edges,
  layer: 'components' as const,
  itinerary: ['web', 'checkout', 'payment', 'shipping', 'cart', 'email'],
  studio: { mode: 'order' as const, order: true, raft: false },
}
let text = ''
for await (const chunk of generate(config, input, AbortSignal.timeout(65000))) text += chunk
const design = compose(text, boutique, question)
if (!design || design.mode !== 'order') throw Error('No valid checkout workspace returned')
const result = createParser(studioLibrary.toJSONSchema(), studioLibrary.root).parse(compile(design))
if (result.meta.errors.length) throw Error('OpenUI validation failed')
console.log('Nebius produced a valid OpenUI checkout workspace.', design.tools.join(', '))
// Only a validated public example is embedded into the portable build.
writeFileSync('.guide.json', JSON.stringify({ question, design, sha: boutique.sha }))
