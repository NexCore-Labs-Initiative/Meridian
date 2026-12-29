import assert from 'node:assert/strict'
import pilot from './pilot.mjs'
import {fromSketch,createTracker} from './position.mjs'
import {simulate} from './simulate.mjs'
import {corridorNetwork} from './matching.mjs'
import {createNavigation} from './navigation.mjs'
import {scienceLandmark as landmark} from './landmarks.mjs'

const points=Object.fromEntries(Object.entries(pilot.points).map(([id,p])=>[id,fromSketch(p,pilot.calibration)]))
const network={points,edges:pilot.edges}
const create=corridorNetwork(network)
const references=new Set()
for(const noise of [0,4,8]){
 let walks=0,hints=0,withHints=0,frames=0,arrived=0
 for(const route of pilot.routes)for(const nodes of [route.nodes,[...route.nodes].reverse()]){
  for(let seed=1;seed<=10;seed++){
   const normal=createNavigation(network,nodes)
   const guided=createNavigation(network,nodes,{landmark})
   const tracker=createTracker(),matcher=create(),seen=new Set()
   walks++
   for(const {sample,now} of simulate(nodes.map(id=>points[id]),{noise,seed,arrivalMs:12000})){
    const estimate=tracker.update(sample,now)
    const match=matcher.update(estimate,sample.accuracy)
    const result=guided.update(match,now,estimate)
    frames++
    const events=result.events.filter(e=>e.type!=='landmark')
    assert.deepEqual({...result,events},normal.update(match,now,estimate))
    if(events.some(e=>e.type==='arrived'))arrived++
    for(const cue of result.events.filter(e=>e.type==='landmark')){
     assert.equal(match.reason,'matched')
     const i=nodes.indexOf(cue.node)
     assert.ok(i>0&&i<nodes.length-1&&!seen.has(cue.node))
     assert.ok(cue.metres>0&&cue.metres<=10)
     assert.match(cue.ar,/[\u0600-\u06FF]/)
     assert.match(cue.en,/[a-z]/i)
     assert.ok(!/undefined|null/.test(cue.ar+cue.en))
     const [a,b,c]=nodes.slice(i-1,i+2).map(id=>points[id])
     const heading=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
     const delta=heading(b,c)-heading(a,b)
     const expected=Math.cos(delta)>=.5?'straight':Math.sin(delta)>0?'left':'right'
     assert.equal(cue.action,expected)
     for(const ref of cue.references)references.add(ref.id)
     seen.add(cue.node)
     hints++
    }
   }
   if(seen.size)withHints++
  }
 }
 assert.ok(hints>0)
 console.log({noise,walks,frames,arrived,hints,withHints})
}
for(const id of ['m1','m2','court','eastCourt'])assert.ok(references.has(id))
console.log([...references].sort())

// Field-specific runs beyond the door-to-lab matrix.
function inspect(nodes){
 const nav=createNavigation(network,nodes,{landmark})
 const matcher=create(),tracker=createTracker(),hints=[]
 for(const {sample,now} of simulate(nodes.map(id=>points[id]),{noise:0})){
  const estimate=tracker.update(sample,now)
  const result=nav.update(matcher.update(estimate,sample.accuracy),now,estimate)
  hints.push(...result.events.filter(e=>e.type==='landmark'))
 }
 return hints
}
const west=['S1','hall','s1','liftWest','a','N1']
for(const nodes of [west,[...west].reverse()]){
 const atLift=inspect(nodes).find(e=>e.node==='liftWest')
 assert.equal(atLift.references[0].id,nodes[0]==='S1'?'m1':'m2')
 console.log(nodes[0],atLift.ar,atLift.en)
}
assert.ok(inspect(['N1','a','b','c','bend','N2']).some(e=>e.node==='b'))
assert.ok(inspect(['N3','e','liftEast','s4','S3']).some(e=>e.node==='liftEast'))
