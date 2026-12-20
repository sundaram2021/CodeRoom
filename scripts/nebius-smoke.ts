import {generate} from '../server/nebius'
import {parsePlan} from '../src/ai/program'
import {createParser} from '@openuidev/react-lang'
import {library} from '../src/ai/library'
const key=process.env.NEBIUS_OPENUI_API_KEY
if(!key)throw Error('Set NEBIUS_OPENUI_API_KEY for the integration test')
const ids=['web','checkout','payment']
const nodes=ids.map(id=>({id,name:id,kind:'service',language:'Go',file:id+'/main.go'}))
const edges:[string,string][]=[['web','checkout'],['checkout','payment']]
const question='Show me the request path from web to payment. Include a TracePath control.'
const config={NEBIUS_OPENUI_API_KEY:key,NEBIUS_MODEL:process.env.NEBIUS_MODEL}
let text=''
for await (const chunk of generate(config,{question,selected:'',nodes,edges},AbortSignal.timeout(45000))){
  text+=chunk
}
const plan=parsePlan(text,ids,edges)
if(!plan.includes('TracePath("web", "payment")'))throw Error('No valid trace returned')
const result=createParser(library.toJSONSchema(),library.root).parse(plan)
if(result.meta.errors.length)throw Error('OpenUI validation failed')
console.log('Nebius produced a valid, interactive OpenUI path.')
