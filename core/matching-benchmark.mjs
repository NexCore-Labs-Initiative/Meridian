import assert from 'node:assert/strict'
import scenarios from './pilot.mjs'
import {simulate} from './simulate.mjs'
import {fromSketch,createTracker} from './position.mjs'
import {corridorNetwork} from './matching.mjs'

const points=Object.fromEntries(Object.entries(scenarios.points).map(([id,p])=>[id,fromSketch(p,scenarios.calibration)]))
const create=corridorNetwork({points,edges:scenarios.edges})
const events={12:{dx:80},14:{accuracy:55},17:{delayMs:3000}}
for(let i=20;i<45;i++) events[i]={drop:true}
const report=[]
for(const [profile,options] of Object.entries({clean:{noise:0},noisy:{},disrupted:{events,arrivalMs:30000}})){
 let runs=0,total=0,matched=0,correct=0,before=0,after=0
 const skipped={}
 for(const route of scenarios.routes){
  const path=route.points.map(p=>fromSketch(p,scenarios.calibration))
  for(let seed=1;seed<=10;seed++){
   const tracker=createTracker(),matcher=create()
   runs++
   for(const {sample,now,truth,segment} of simulate(path,{...options,seed})){
    total++
    const estimate=sample?tracker.update(sample,now):tracker.tick(now)
    const result=matcher.update(estimate,sample?.accuracy)
    if(!result.point){
     const reason=sample?result.reason:'missing'
     skipped[reason]=(skipped[reason]??0)+1
     continue
    }
    assert.ok(sample && estimate.accepted)
    matched++
    // Only the evaluator sees the route, truth and current edge.
    if(result.edge===route.edges[Math.min(segment,route.edges.length-1)]) correct++
    const error=p=>(p.x-truth.x)**2+(p.y-truth.y)**2
    before+=error(estimate.point)
    after+=error(result.point)
   }
  }
 }
 // Missing sensor frames cannot be matched. Keep them in the published coverage.
 const available=total-(skipped.missing??0)
 assert.ok(matched/available>.65 && correct/matched>.9,
  profile+' available coverage '+matched+'/'+available+', correct segments '+correct+'/'+matched)
 if(profile==='disrupted')assert.equal(skipped.missing,25*runs)
 assert.equal(matched+Object.values(skipped).reduce((a,b)=>a+b,0),total)
 if(profile==='clean')assert.ok(after<1e-10)
 else assert.ok(after<before)
 const rms=v=>Math.sqrt(v/matched).toFixed(3)
 console.log(profile,'unmatched:',skipped)
 report.push({profile,runs,total,matched,correct,coverage:(100*matched/total).toFixed(1),
  correctPct:(100*correct/matched).toFixed(1),filteredRMSE:rms(before),matchedRMSE:rms(after)})
}
console.table(report)
