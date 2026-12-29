import assert from 'node:assert/strict'
import test from 'node:test'
import {createFusionTracker} from './fusion.mjs'
import {simulatedMotion} from './motion-sim.mjs'
import {createTracker} from './position.mjs'
import {createNavigation} from './navigation.mjs'

const fix=(timestamp,x=0,accuracy=4)=>({timestamp,x,y:0,accuracy})
const step=(timestamp,heading=90,metres=1)=>({start:timestamp-1000,timestamp,heading,metres})

test('Motion needs an anchor and cannot confirm a fix during loss',()=>{
 const t=createFusionTracker()
 assert.equal(t.update(null,0,step(0)).point,null)
 t.update(fix(1000),1000)
 const east=t.update(null,2000,step(2000))
 assert.equal(east.point.x,1)
 assert.equal(east.accepted,false)
 assert.ok(east.predicted)
 const north=t.update(null,3000,step(3000,0))
 assert.equal(north.point.y,1)
 assert.ok(north.uncertainty>east.uncertainty)
 t.reset()
 assert.equal(t.update(null,0).state,'waiting')
})

test('Prediction is bounded and never refreshes absolute fix age',()=>{
 const t=createFusionTracker()
 t.update(fix(0),0)
 for(let i=1;i<=20;i++){
  const out=t.update(null,i*1000,step(i*1000))
  assert.equal(out.accepted,false)
  assert.equal(!!out.predicted,i<=15)
  if(i===20)assert.equal(out.state,'stale')
 }
 assert.equal(t.update(fix(21000,50),21000,step(21000)).point.x,50)
})

test('Invalid motion falls back to unmodified GPS',()=>{
 for(const motion of [null,step(0),step(1000,NaN),step(1000,400),step(1000,0,-1),
  step(1000,90,4),{...step(1000),start:42}]){
  const t=createFusionTracker(),gps=createTracker()
  t.update(fix(0),0)
  gps.update(fix(0),0)
  assert.deepEqual(t.update(fix(1000,2),1000,motion),gps.update(fix(1000,2),1000))
 }
})

test('Precise fixes win and rejected observations cannot drag a prediction',()=>{
 const t=createFusionTracker()
 t.update(fix(0),0)
 const spike=t.update(fix(1000,80),1000,step(1000))
 assert.equal(spike.reason,'jump')
 assert.equal(spike.accepted,false)
 assert.equal(spike.point.x,1)
 assert.equal(t.update(fix(2000,3,1),2000,step(2000)).point.x,3)
})

test('Long loss followed by a stationary stop retains the absolute estimate',()=>{
 const t=createFusionTracker(),gps=createTracker()
 t.update(fix(0),0)
 gps.update(fix(0),0)
 for(let i=1;i<10;i++)t.update(null,i*1000,step(i*1000))
 for(let i=10;i<=20;i++){
  const now=i*1000,s=fix(now,10)
  assert.deepEqual(t.update(s,now,step(now,0,0)),gps.update(s,now))
 }
 assert.equal(t.update(fix(21000,11),21000,step(21000)).moving,true)
})

test('Moving with uncertain readings requires extra confirmation at the destination',()=>{
 const nav=createNavigation({points:{a:{x:0,y:0},b:{x:20,y:0}},
  edges:[{name:'ab',a:'a',b:'b',open:true}]},['a','b'])
 for(let i=1;i<=5;i++){
  const timestamp=i*1000
  const out=nav.update({reason:'matched',edge:'ab',fraction:1,point:{timestamp}},
   timestamp,{uncertainty:3,moving:true})
  assert.equal(out.state,i===5?'arrived':'on-route')
 }
})

test('Synthetic readings are reproducible and independent of absolute origin',()=>{
 const a=simulatedMotion(42),b=simulatedMotion(42)
 for(let i=0;i<50;i++)assert.deepEqual(a({x:i,y:0},i*1000),b({x:i+100,y:20},i*1000))
})
