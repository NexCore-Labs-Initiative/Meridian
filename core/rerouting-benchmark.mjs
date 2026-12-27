import assert from 'node:assert/strict'
import pilot from './pilot.mjs'
import {fromSketch,createTracker} from './position.mjs'
import {simulate} from './simulate.mjs'
import {corridorNetwork} from './matching.mjs'
import {createRerouter} from './rerouting.mjs'

const points=Object.fromEntries(Object.entries(pilot.points).map(([id,p])=>[id,fromSketch(p,pilot.calibration)]))
const network={points,edges:pilot.edges}
const makeMatcher=corridorNetwork(network)
function walk(nodes,detour,seed,noise){
  const r=createRerouter(network,nodes),tracker=createTracker(),matcher=makeMatcher()
  let start=0,changes=0
  const result={arrived:false,changes:0,wrongEdge:false}
  function follow(path,stopAtChange){
    for(const {sample,truth,segment} of simulate(path,{seed:seed+changes*1000,noise,pauseMs:start?0:5000,arrivalMs:12000})){
      sample.timestamp+=start
      const now=sample.timestamp
      const estimate=tracker.update(sample,now)
      const match=matcher.update(estimate,sample.accuracy)
      const out=r.update(match,now,estimate)
      if(out.status==='finished'){result.arrived=true;break}
      if(!out.change)continue
      const {waypoints,from,metres}=out.change
      assert.equal(waypoints.at(-1),nodes.at(-1))
      assert.ok(Math.abs(metres-out.navigation.remaining)<1e-6)
      result.changes=++changes
      if(!stopAtChange)continue
      const edge=network.edges.find(e=>e.name===from.edge)
      const i=Math.min(segment,detour.length-2)
      if(![detour[i],detour[i+1]].every(id=>id===edge.a||id===edge.b)){
        result.wrongEdge=true
        break
      }
      // Continue from the simulated walker, never teleport to the estimated fix.
      start=now
      return [truth,...waypoints.map(id=>points[id])]
    }
  }
  const replacement=follow((detour??nodes).map(id=>points[id]),!!detour)
  if(replacement)follow(replacement,false)
  return result
}
const cases=[
 [['N2','bend','c','s3','q1'],['N2','bend','c','d']],
 [['N2','bend','c','s3','q1'],['N2','bend','c','b']],
 [['S2','s3','q1'],['S2','s3','s2','m2']],
 [['N1','a','s1','m2','s2','s3','q1'],['N1','a','b']],
 [['N3','e','s4','q2'],['N3','e','t2']],
 [['S3','s4','q2'],['S3','s4','m3','q1']]
]
for(const noise of [0,4]){
 const trials=[],controls=[]
 for(let seed=201;seed<=220;seed++){
  for(const [nodes,detour] of cases)trials.push(walk(nodes,detour,seed,noise))
  for(const route of pilot.routes)controls.push(walk(route.nodes,null,seed,noise))
 }
 const successes=trials.filter(r=>r.changes===1&&!r.wrongEdge&&r.arrived).length
 const unnecessary=controls.filter(r=>r.changes).length
 console.log({noise,detours:trials.length,rerouted:trials.filter(r=>r.changes).length,
  wrongEdge:trials.filter(r=>r.wrongEdge).length,successes,controls:controls.length,unnecessary})
 if(!noise)assert.equal(successes,trials.length)
 assert.equal(unnecessary,0)
 assert.ok(successes>=trials.length*.9)
}
