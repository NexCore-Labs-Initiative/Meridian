import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import routesFrom from '../assets/routing.js'
import pilot from './pilot.mjs'
import {fromSketch} from './position.mjs'
import {scienceLandmark as landmark} from './landmarks.mjs'
import {qualityPlanner} from './quality.mjs'
import {cases} from './detours.mjs'

const points=Object.fromEntries(Object.entries(pilot.points).map(([id,p])=>[id,fromSketch(p,pilot.calibration)]))
const network={points,edges:pilot.edges}
const trees=new Map()
const planners=new Map()
function plannerFor(id){
 if(!planners.has(id))planners.set(id,qualityPlanner(network,id,{landmark}))
 return planners.get(id)
}
const pairs=[]
for(const start of pilot.places.filter(p=>p.type==='door')){
 const shortest=routesFrom({points:new Map(Object.entries(points)),edges:pilot.edges},start.node)
 for(const end of pilot.places.filter(p=>p.type!=='door')){
  const {nodes}=shortest(end.node)
  const planner=plannerFor(end.node)
  const before=planner.evaluate(nodes)
  const after=planner.from(start.node)
  assert.ok(Math.abs(before.metres-after.minimum)<1e-7)
  assert.ok(after.metres<=before.metres+Math.min(10,before.metres*.1)+1e-7)
  assert.ok(after.score<=before.score+1e-7)
  assert.equal(planner.evaluate(after.nodes).score,after.score)
  const pair={name:start.code+' to '+end.code,before,after}
  pairs.push(pair)
  trees.set(nodes.join('>'),pair)
 }
}
// Weight the same starting plans as lab.mjs. Detour fixtures keep their
// assigned initial plans. These metrics exclude subsequent wrong turns.
const trials=[]
for(let i=0;i<2000;i++){
 const normal=trees.get(pilot.routes[i%pilot.routes.length].nodes.join('>'))
 const [nodes]=cases[i%cases.length]
 const planner=plannerFor(nodes.at(-1))
 const after=planner.from(nodes[0])
 assert.deepEqual(after.nodes,nodes)
 trials.push(normal,normal,normal,normal,{before:planner.evaluate(nodes),after})
}
function summarize(rows){
 const totals=key=>Object.fromEntries(['metres','turns','decisions','marked','unmarked','score'].map(field=>[
  field,+rows.reduce((sum,r)=>sum+r[key][field],0).toFixed(3)
 ]))
 const count=predicate=>rows.filter(({before,after})=>predicate(before,after)).length
 return {plans:rows.length,changed:count((a,b)=>a.nodes.join()!==b.nodes.join()),
  fewerTurns:count((a,b)=>b.turns<a.turns),moreTurns:count((a,b)=>b.turns>a.turns),
  before:totals('before'),after:totals('after')}
}
const report={initial:summarize(trials),catalog:summarize(pairs),
 changes:pairs.filter(({before,after})=>before.nodes.join()!==after.nodes.join())}
console.log(report.initial,report.catalog,report.changes.map(r=>r.name))
if(process.argv.includes('--write'))writeFileSync(new URL('./quality-routes.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
