import assert from 'node:assert/strict'
import pilot from './pilot.mjs'
import {fromSketch,createTracker} from './position.mjs'
import {simulate} from './simulate.mjs'
import {corridorNetwork} from './matching.mjs'
import {createNavigation} from './navigation.mjs'
const points=Object.fromEntries(Object.entries(pilot.points).map(([id,p])=>[id,fromSketch(p,pilot.calibration)]))
const network={points,edges:pilot.edges}
const create=corridorNetwork(network)
for(const noise of [0,4]){
 let runs=0,arrived=0,departures=0,early=0,turns=0
 for(const route of pilot.routes)for(let seed=1;seed<=10;seed++){
  const tracker=createTracker(),matcher=create(),nav=createNavigation(network,route.nodes)
  const path=route.nodes.map(n=>points[n])
  const end=path.at(-1)
  runs++
  for(const {now,sample,truth} of simulate(path,{noise,seed,arrivalMs:12000})){
   const estimate=tracker.update(sample,now)
   const match=matcher.update(estimate,sample.accuracy)
   const result=nav.update(match,now,estimate)
   for(const event of result.events){
    if(event.type==='arrived'){
     arrived++
     if(Math.hypot(truth.x-end.x,truth.y-end.y)>3)early++
    }
    if(event.type==='off-route')departures++
    if(['left','right'].includes(event.type))turns++
   }
  }
 }
 console.log({noise,runs,arrived,early,departures,turns})
 if(!noise){
  assert.equal(arrived,runs)
  assert.equal(early+departures,0)
 }
}

// Independent wrong-turn runs. At c take the upper corridor east, return and finish.
const planned=['N2','bend','c','s3','q1']
const detour=['N2','bend','c','d','c','s3','q1'].map(n=>points[n])
let detected=0,rejoined=0,finished=0
for(let seed=101;seed<=150;seed++){
 const tracker=createTracker(),matcher=create(),nav=createNavigation(network,planned)
 const events=[]
 for(const {now,sample} of simulate(detour,{noise:4,seed,arrivalMs:12000})){
  const estimate=tracker.update(sample,now)
  const match=matcher.update(estimate,sample.accuracy)
  events.push(...nav.update(match,now,estimate).events.map(e=>e.type))
 }
 if(events.includes('off-route'))detected++
 if(events.indexOf('off-route')>=0&&events.indexOf('rejoined')>events.indexOf('off-route'))rejoined++
 if(events.includes('arrived'))finished++
}
console.log({detours:50,detected,rejoined,finished})
assert.ok(detected>=45&&rejoined>=45&&finished>=45)
