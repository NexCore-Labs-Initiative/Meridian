import test from 'node:test'
import assert from 'node:assert/strict'
import {registration as r,alignedPlane,acquisition} from './alignment.mjs'

test('Fixed scale and held-out facade points stay within 3 m of the image',()=>{
 const plane=alignedPlane(r)
 assert.equal(r.metresPerPixel,20/66)
 for(const [x,y,lat,lon] of [[528,155,32.14,4.31],[534,363,30.14,4.46]]){
  const p=plane.fromFix({coords:{latitude:23+35/60+lat/3600,longitude:58+10/60+lon/3600}})
  assert.ok(Math.hypot(p.x-(x-r.x)*20/66,p.y-(r.y-y)*20/66)<3)
 }
})
test('Rotation is reversible and preserves distance',()=>{
 for(const rotation of [r.rotation,0,Math.PI/2]){
  const plane=alignedPlane({...r,rotation})
  const f=plane.toFix({x:60,y:-30,accuracy:4,timestamp:12})
  const p=plane.fromFix(f)
  assert.ok(Math.hypot(p.x-60,p.y+30)<1e-6)
  assert.equal(p.timestamp,12)
  assert.equal(p.accuracy,4)
 }
})
test('First outlier cannot seed tracking, duplicates cannot confirm a fix',()=>{
 const gate=acquisition()
 const check=(x,t)=>gate.check({x,y:0,accuracy:8,timestamp:t},t)
 assert.equal(check(50,0),'wait')
 assert.equal(check(0,1000),'wait')
 assert.equal(check(0,1000),'ignore')
 assert.equal(check(0,1200),'wait')
 assert.equal(check(1,2000),'accept')
 gate.commit(2000)
 assert.equal(check(2,10000),'wait')
 assert.equal(check(3,11000),'accept')
 gate.reset()
 assert.equal(check(1,12000),'wait')
})
test('Malformed, poor, stale or future observations cannot confirm a location',()=>{
 const gate=acquisition()
 const fix={x:0,y:0,timestamp:1000,accuracy:3}
 for(const change of [{x:NaN},{timestamp:10001},{timestamp:2000},{accuracy:21},{accuracy:0}]){
  assert.equal(gate.check({...fix,timestamp:9000,...change},10000),'reject')
 }
 assert.equal(gate.check({...fix,timestamp:10000},10000),'wait')
})
