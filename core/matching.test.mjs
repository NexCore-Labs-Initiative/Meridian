import test from 'node:test'
import assert from 'node:assert/strict'
import {corridorNetwork} from './matching.mjs'
import {createTracker} from './position.mjs'

const xy=(x,y)=>({x,y})
const edge=(a,b)=>({a,b,name:a+b,open:true})
const graph={points:{A:xy(0,0),B:xy(50,0),C:xy(0,5),D:xy(50,5)},
 edges:[edge('A','B'),edge('B','D'),edge('C','D')]}
const create=corridorNetwork(graph)
const fix=(x,y,timestamp=0,accuracy=4)=>({x,y,timestamp,accuracy})

test('Projection clamps to endpoints and reports metric offset',()=>{
 const m=create()
 const p=m.match(fix(10,-2))
 assert.equal(p.edge,'AB')
 assert.equal(p.offset,2)
 assert.equal(p.fraction,.2)
 assert.equal(create().match(fix(-1,0)).fraction,0)
 assert.equal(create().match(fix(55,10)).point,null)
})
test('Parallel corridors require evidence and a reachable connection',()=>{
 assert.equal(create().match(fix(12,2.5)).reason,'ambiguous')
 const m=create()
 assert.equal(m.match(fix(12,0)).edge,'AB')
 assert.equal(m.match(fix(13,4,1000)).edge,'AB')
 assert.equal(m.match(fix(13,6.5,2000)).reason,'disconnected')
 assert.equal(m.match(fix(13,5,11000)).edge,'CD')
})
test('A turn through a junction and reversal are allowed',()=>{
 const m=create()
 assert.equal(m.match(fix(48,0)).edge,'AB')
 assert.equal(m.match(fix(50,0,1000)).reason,'ambiguous')
 assert.equal(m.match(fix(50,2,2000)).edge,'BD')
 assert.equal(m.match(fix(48,5,4000)).edge,'CD')
 assert.equal(m.match(fix(49,5,5000)).edge,'CD')
})
test('Closed segments never connect a route',()=>{
 const m=corridorNetwork(graph,new Set(['BD']))()
 assert.equal(m.match(fix(48,0)).edge,'AB')
 assert.equal(m.match(fix(48,5,1000,1)).reason,'disconnected')
 assert.equal(m.match(fix(50,2.5,2000,1)).reason,'outside')
})
test('Crossing lines without a shared node are not connected',()=>{
 const m=corridorNetwork({points:{...graph.points,E:xy(20,-10),F:xy(20,10)},edges:[edge('A','B'),edge('E','F')]})()
 assert.equal(m.match(fix(17,0,0,1)).edge,'AB')
 assert.equal(m.match(fix(20,3,1000,1)).reason,'disconnected')
})
test('Inputs and session continuity',()=>{
 const m=create()
 assert.equal(m.match(fix(NaN,1)).reason,'invalid')
 assert.equal(m.match(fix(1,0,0,15)).reason,'weak')
 assert.equal(m.match(fix(1,0)).reason,'order')
 m.reset()
 assert.equal(m.match(fix(1,0)).edge,'AB')
 assert.equal(m.match(fix(49,0,1000)).point,null)
 assert.throws(()=>corridorNetwork({...graph,edges:[edge('A','A')]}))
})
test('Tracker spikes and missing fixes cannot create matches',()=>{
 const m=create(), t=createTracker()
 const feed=p=>m.update(t.update(p,p.timestamp),p.accuracy)
 assert.equal(feed(fix(12,0)).edge,'AB')
 assert.equal(m.update(t.tick(500)).reason,'missing')
 assert.equal(feed(fix(130,0,1000)).reason,'jump')
 assert.equal(m.update(t.tick(21000)).reason,'stale')
 assert.equal(feed(fix(12,5,22000)).edge,'CD')
})
