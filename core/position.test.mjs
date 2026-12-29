import test from 'node:test'
import assert from 'node:assert/strict'
import {createTracker,localPlane,fromSketch} from './position.mjs'
import {simulate,evaluate} from './simulate.mjs'

const start={x:0,y:0},end={x:10,y:0}
const fix=(timestamp,x=0,accuracy=3)=>({timestamp,x,y:0,accuracy})
test('Local geolocation round trip and rotated sketch',()=>{
  const plane=localPlane({lat:23.59,lon:58.16})
  const p=plane.fromFix(plane.toFix(fix(1000,55)))
  assert.ok(Math.abs(p.x-55)<1e-6)
  assert.deepEqual(fromSketch([2,3],{x:1,y:5,a:0,b:1}),{x:-2,y:1})
  assert.throws(()=>localPlane({lat:90,lon:0}))
})
test('Jump and weak signal do not poison the next estimate',()=>{
  const t=createTracker()
  t.update(fix(0),0)
  assert.equal(t.update(fix(1000,100),1000).reason,'jump')
  assert.equal(t.update(fix(2000,100,80),2000).reason,'weak')
  const result=t.update(fix(3000,3),3000)
  assert.ok(result.accepted && result.point.x>0 && result.point.x<3)
})
test('Stale readings, duplicates and invalid input cannot refresh a fix',()=>{
  const t=createTracker()
  assert.equal(t.update(null,0).state,'waiting')
  t.update(fix(100),100)
  for(const sample of [fix(100),fix(90),fix(2000),fix(200,NaN),fix(200,0,0)])assert.equal(t.update(sample,500).accepted,false)
  assert.equal(t.update(fix(99),20100).state,'stale')
  assert.equal(t.tick(22000).point.timestamp,100)
  assert.equal(t.update(fix(23000,70),23000).reason,'recovered')
  assert.equal(t.tick(23000).point.x,70)
  assert.throws(()=>t.tick(0))
  t.reset()
  assert.equal(t.tick(0).point,null)
})
test('Seeded walk follows corners, waits and ends at the target',()=>{
  const path=[start,start,end,{x:10,y:10}]
  const frames=[...simulate(path,{pauseMs:2000,speed:2})]
  assert.deepEqual(frames,[...simulate(path,{pauseMs:2000,speed:2})])
  assert.deepEqual(frames[2].truth,start)
  assert.deepEqual(frames[7].truth,end)
  assert.deepEqual(frames.at(-1).truth,path.at(-1))
  assert.throws(()=>[...simulate(path,{intervalMs:0})])
})
test('Blackout does not fabricate movement or zero error',()=>{
  const stats=evaluate(simulate([start],{pauseMs:1000,events:{0:{drop:true},1:{drop:true}}}))
  assert.equal(stats.missing,2)
  assert.equal(stats.processedRMSE,null)
})
test('Synthetic disruptions are classified without exposing truth to tracker',()=>{
  const stats=evaluate(simulate([start,end],{events:{1:{dx:90},2:{accuracy:50},3:{delayMs:4000}}}))
  assert.deepEqual(stats.rejected,{jump:1,weak:1,order:1})
  assert.ok(stats.processedRMSE<stats.rawRMSE)
})

test('High precision fixes keep their timing through a corner',()=>{
  const stats=evaluate(simulate([start,end,{x:10,y:10}],{noise:0,intervalMs:500}))
  assert.equal(stats.processedRMSE,0)
})
test('An outage during a short walk still covers recovery at the destination',()=>{
  const frames=simulate([start,end],{arrivalMs:30000,events:Object.fromEntries(Array.from({length:25},(_,i)=>[i+20,{drop:true}]))})
  const tracker=createTracker()
  let state
  for(const frame of frames){
    state=frame.sample?tracker.update(frame.sample,frame.now):tracker.tick(frame.now)
    if(frame.now===39000)assert.equal(state.state,'stale')
    if(frame.now===45000)assert.equal(state.reason,'recovered')
  }
  assert.equal(state.state,'live')
})

test('Uncertainty shrinks with independent fixes and resets after loss',()=>{
 const t=createTracker()
 assert.equal(t.update(fix(0,0,8),0).uncertainty,8)
 assert.ok(t.update(fix(1000,1,8),1000).uncertainty<8)
 assert.equal(t.update(fix(22000,40,8),22000).uncertainty,8)
 assert.equal(t.update(fix(23000,42,1),23000).point.x,42)
 t.reset()
 assert.equal(t.update(fix(0,0,4),0).uncertainty,4)
})
