import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {virtualCampus} from './virtual-campus.mjs'
import {simulate} from './simulate.mjs'
import {simulatedMotion} from './motion-sim.mjs'
import {createFusionTracker} from './fusion.mjs'
import {corridorNetwork} from './matching.mjs'
import {createNavigation} from './navigation.mjs'

const campus=virtualCampus()
const {places,network}=campus
const matcher=corridorNetwork(network)
const counts={orderedPairs:0,sameBuilding:0,betweenBuildings:0,stepFree:0}
const rooms=[]
for(const a of places.values())for(const b of places.values()){
 const plan=campus.route(a.code,b.code)
 assert.equal(plan.nodes[0],a.node)
 assert.equal(plan.nodes.at(-1),b.node)
 assert.ok(plan.metres<=plan.minimum+Math.min(10,.1*plan.minimum)+1e-8)
 assert.equal(plan.transfers.length,Math.abs(a.building.charCodeAt(0)-b.building.charCodeAt(0)))
 const accessible=campus.route(a.code,b.code,{stepFree:true})
 assert.ok(accessible && accessible.transfers.every(t=>t.edge.endsWith('-north')))
 counts.stepFree++
 counts.orderedPairs++
 counts[a.building===b.building?'sameBuilding':'betweenBuildings']++
 if(a.type==='room'&&b.type==='room'&&a.code!==b.code)rooms.push({a,b,plan})
}
const closures=[]
for(const {name} of network.edges.filter(e=>e.connector)){
 const closed=new Set([name])
 let checked=0
 for(const {a,b} of rooms){
  const rerouted=campus.route(a.code,b.code,{closed})
  assert.ok(rerouted && !rerouted.transfers.some(t=>t.edge===name))
  checked++
 }
 closures.push({name,checked})
}
const profiles=[],failures=[]
for(const noise of [0,4,8]){
 const row={noise,runs:0,localPass:0,crossPass:0,early:0,timeout:0,offRouteTrips:0}
 for(const {a,b,plan} of rooms)for(let seed=1;seed<=10;seed++){
  const nav=createNavigation(network,plan.nodes)
  const tracker=createFusionTracker(),match=matcher(),motion=simulatedMotion(seed)
  const path=plan.nodes.map(k=>network.points[k])
  const end=path.at(-1)
  row.runs++
  let outcome='timeout',off=false
  for(const {sample,truth,now} of simulate(path,{seed,noise,pauseMs:5000,arrivalMs:12000})){
   const estimate=tracker.update(sample,now,motion(truth,now))
   const result=nav.update(match.update(estimate,sample.accuracy),now,estimate)
   if(result.state==='off-route')off=true
   if(result.state==='arrived'){
    outcome=Math.hypot(truth.x-end.x,truth.y-end.y)>3?'early':a.building===b.building?'localPass':'crossPass'
    break
   }
  }
  if(off)row.offRouteTrips++
  if(outcome==='timeout'||outcome==='early')failures.push({from:a.code,to:b.code,noise,seed,outcome})
  row[outcome]++
 }
 profiles.push(row)
}
assert.equal(profiles[0].localPass+profiles[0].crossPass,profiles[0].runs)
console.log(counts)
console.table(profiles)
if(process.argv.includes('--write'))
 writeFileSync(new URL('./campus-results.json',import.meta.url),JSON.stringify({counts,closures,profiles,failures},null,2)+'\n')
