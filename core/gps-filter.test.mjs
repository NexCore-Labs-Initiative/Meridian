import test from 'node:test'
import assert from 'node:assert/strict'
import {createGpsFilter} from './gps-filter.mjs'
import {createFusionTracker} from './fusion.mjs'

function feed(filter,t,x,accuracy=5,y=0){
 const timestamp=t*1000
 return filter.update({x,y,accuracy,timestamp},timestamp)
}

test('stationary oscillations decrease without dropping fixes',()=>{
 function travel(filter){
  let total=0,last=0
  for(let i=0;i<35;i++){
   const out=feed(filter,i,Math.sin(i)*2)
   assert.ok(out.accepted)
   total+=Math.abs(out.point.x-last)
   last=out.point.x
  }
  return total
 }
 assert.ok(travel(createGpsFilter())<travel(createFusionTracker()))
})

test('a single jump cannot seed subsequent positions',()=>{
 const filter=createGpsFilter()
 feed(filter,0,0)
 assert.equal(feed(filter,1,12).reason,'jump')
 assert.equal(feed(filter,2,0).point.x,0)
 assert.equal(feed(filter,2,1).accepted,false)
 assert.equal(feed(filter,3,1,25).accepted,false)
})

test('sustained motion reduces lag and stopping does not rewind the track',()=>{
 for(const accuracy of [3,5,10]){
  const filter=createGpsFilter(),baseline=createFusionTracker()
  let previous=0
  for(let i=0;i<45;i++){
   const x=Math.min(i,20)*1.25
   const out=feed(filter,i,x,accuracy)
   const old=feed(baseline,i,x,accuracy)
   assert.ok(out.accepted&&out.uncertainty>=accuracy)
   if(i>=10&&i<=20)assert.ok(Math.abs(x-out.point.x)<Math.abs(x-old.point.x))
   assert.ok(out.point.x>=previous-1e-6)
   previous=out.point.x
  }
  assert.ok(Math.abs(previous-25)<.01)
 }
})

test('slow progress remains visible and sub-metre fixes stay exact',()=>{
 const filter=createGpsFilter()
 for(let i=0;i<40;i++)feed(filter,i,0,4,i*.25)
 assert.ok(feed(filter,40,0,4,10).point.y>8)
 assert.equal(feed(filter,41,0,.9,10.25).point.y,10.25)
})

test('reset discards history including walking response',()=>{
 const filter=createGpsFilter()
 for(let i=0;i<10;i++)feed(filter,i,i)
 filter.reset()
 const fresh=createGpsFilter()
 for(let i=0;i<4;i++)assert.deepEqual(feed(filter,i,80+i),feed(fresh,i,80+i))
})
