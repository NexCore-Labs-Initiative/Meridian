import assert from 'node:assert/strict'
import {scienceLandmark} from './landmarks.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import pilot from './pilot.mjs'
import {cases} from './detours.mjs'
import {fromSketch,createTracker} from './position.mjs'
import {simulate} from './simulate.mjs'
import {corridorNetwork} from './matching.mjs'
import {createRerouter} from './rerouting.mjs'

import {createFusionTracker} from './fusion.mjs'
import {simulatedMotion} from './motion-sim.mjs'
import {createCampus} from './campus.mjs'
const campus=process.argv.includes('--campus')?
 createCampus([{id:'SCI',origin:[0,0],map:pilot,landmark:scienceLandmark}]):null
const qualify=node=>campus?'SCI:'+node:node
// Compare local labels to the saved single-building report only after checking scope.
function localLabel(node){
 if(!campus)return node
 const [building,id]=node.split(':')
 assert.equal(building,'SCI')
 return id
}
const quality=!!campus||process.argv.includes('--quality')
const fusion=quality||process.argv.includes('--fusion')
const holdout=process.argv.includes('--holdout')
const checkLandmarks=fusion||process.argv.includes('--check-landmarks')
let missing=0,predicted=0,gapSquared=0
const network=campus?.network??{
 points:Object.fromEntries(Object.entries(pilot.points).map(([id,p])=>[id,fromSketch(p,pilot.calibration)])),
 edges:pilot.edges
}
const {points}=network
const matcherFactory=corridorNetwork(network)
const gap=Object.fromEntries(Array.from({length:12},(_,i)=>[i+6,{drop:true}]))
const profiles=[
 ['baseline',{noise:0}],
 ['moderate',{noise:4}],
 ['heavy',{noise:8}],
 ['outage',{noise:4,events:{...gap,18:{dx:80},19:{delayMs:15000}}}],
 ['detour',{noise:4}]
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const coordinates=nodes=>nodes.map(id=>points[id])
function journey(index,profile,options){
 const seed=(holdout?30001:10001)+index
 const [base,detour]=profile==='detour'?cases[index%cases.length]:[pilot.routes[index%pilot.routes.length].nodes]
 const original=base.map(qualify),alternate=detour?.map(qualify)
 const motion=fusion?simulatedMotion(seed):null
 const tracker=fusion?createFusionTracker():createTracker(),matcher=matcherFactory(),router=createRerouter(network,original,checkLandmarks?{landmark:campus?.landmark??scienceLandmark,quality}:{})
 const plan=router.initialPlan?.nodes??original
 // Preserve the planted wrong turns in both arms.
 if(alternate)assert.deepEqual(plan,original)
 const end=points[plan.at(-1)]
 const stats={seed,profile,path:(alternate??plan).map(localLabel).join('>'),changes:0,frames:0,live:0,squared:0}
 const finish=outcome=>({...stats,outcome})
 let path=coordinates(alternate??plan),offset=0
 // Keep tracker state across the wrong turn. Never move the walker to a GPS fix.
 for(let leg=0;leg<2;leg++){
  const frames=simulate(path,{...options,seed:seed+leg*100000,speed:[1,1.25,1.5][Math.floor(index/11)%3],
   pauseMs:leg?0:5000,arrivalMs:12000})
  let resume=false
  for(const frame of frames){
   if(leg&&frame.now===0)continue
   const {sample,truth,segment}=frame
   const now=frame.now+offset
   if(sample)sample.timestamp+=offset
   const estimate=fusion?tracker.update(sample,now,motion(truth,now)):
    sample?tracker.update(sample,now):tracker.tick(now)
   if(!sample && estimate.point){
    missing++
    if(estimate.predicted)predicted++
    gapSquared+=distance(estimate.point,truth)**2
   }
   stats.frames++
   if(estimate.state==='live'&&sample){
    stats.live++
    stats.squared+=distance(estimate.point,truth)**2
   }
   const match=sample?matcher.update(estimate,sample.accuracy):null
   const result=router.update(match,now,estimate)
   if(result.status==='finished'){
    if(distance(truth,end)>3)return finish('early')
    return finish(alternate&&!leg?'missed':'pass')
   }
   if(!result.change)continue
   stats.changes++
   if(!alternate)return finish('falseReroute')
   if(leg)return finish('repeated')
   const {waypoints,from}=result.change
   assert.equal(waypoints.at(-1),plan.at(-1))
   const edge=network.edges.find(e=>e.name===from.edge)
   const i=Math.min(segment,alternate.length-2)
   if(![alternate[i],alternate[i+1]].every(n=>n===edge.a||n===edge.b))return finish('wrongEdge')
   path=[truth,...coordinates(waypoints)]
   offset=now
   resume=true
   break
  }
  if(!resume)break
 }
 return finish(alternate&&!stats.changes?'missed':'timeout')
}

const rows=profiles.flatMap(([name,options])=>Array.from({length:2000},(_,i)=>journey(i,name,options)))
assert.equal(rows.length,10000)
const summary={}
for(const name of [...profiles.map(([n])=>n),'all']){
 const group=rows.filter(r=>name==='all'||r.profile===name)
 const sum=k=>group.reduce((total,r)=>total+r[k],0)
 const counts={runs:group.length}
 for(const {outcome} of group)counts[outcome]=(counts[outcome]??0)+1
 summary[name]={...counts,frames:sum('frames'),liveSamples:sum('live'),rmseM:+Math.sqrt(sum('squared')/sum('live')).toFixed(3)}
}
const failures=rows.filter(r=>r.outcome!=='pass').map(({profile,seed,path,outcome})=>[profile,seed,path,outcome])
const report={summary,columns:['profile','seed','initialWalk','firstFailure'],failures}
console.table(summary)
const gapStats={missing,predicted,gapRMSE:Math.sqrt(gapSquared/missing)}
console.log(gapStats)
if(fusion||holdout){
 const file=quality?(holdout?'quality-holdout':'quality-results'):holdout?(fusion?'fusion-holdout':'control-holdout'):'fusion-results'
 const url=new URL('./'+file+'.json',import.meta.url)
 if(campus||process.argv.includes('--verify')){
  assert.deepEqual({...report,gapStats},JSON.parse(readFileSync(url,'utf8')))
  console.log('Matched saved summary, gap statistics and all failure rows: '+file)
 }else if(process.argv.includes('--write'))writeFileSync(url,JSON.stringify({...report,gapStats})+'\n')
}else if(checkLandmarks){
 assert.deepEqual(report,JSON.parse(readFileSync(new URL('./lab-results.json',import.meta.url),'utf8')))
 console.log('Landmark replay matches the saved report and all failure rows.')
}else if(process.argv.includes('--write'))writeFileSync(new URL('./lab-results.json',import.meta.url),JSON.stringify(report)+'\n')
assert.equal(summary.baseline.pass,2000)
