import {createNavigation} from './navigation.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const points={a:{x:0,y:0},b:{x:10,y:0},c:{x:20,y:0},d:{x:20,y:10},e:{x:10,y:-10}}
const edges=['ab','cb','cd','be'].map(name=>({name,a:name[0],b:name[1],open:true}))
const start=(nodes=['a','b','c','d'])=>createNavigation({points,edges},nodes)
const fix=(edge,fraction,timestamp)=>({reason:'matched',point:{timestamp},edge,fraction})
const step=(nav,id,f,t)=>nav.update(fix(id,f,t),t)
test('Straight junction, reversed link and left turn emit once',()=>{
 const nav=start()
 step(nav,'ab',.8,0)
 assert.equal(step(nav,'cb',.8,2000).events[0].type,'straight')
 assert.equal(step(nav,'cb',.1,6000).remaining,11)
 assert.equal(step(nav,'cd',.2,8000).events[0].type,'left')
 assert.deepEqual(step(nav,'cd',.3,9000).events,[])
})
test('Reverse direction is a right turn',()=>{
 const nav=start(['d','c','b'])
 step(nav,'cd',.2,0)
 assert.equal(step(nav,'cb',.3,2000).events[0].type,'right')
})
test('Brief drift or no match is not a departure',()=>{
 const nav=start()
 step(nav,'ab',.9,0)
 step(nav,'be',.1,1000)
 step(nav,'be',.2,2000)
 nav.update({reason:'ambiguous'},3000)
 assert.equal(step(nav,'be',.4,4000).state,'on-route')
 step(nav,'be',.5,5000)
 assert.equal(step(nav,'be',.6,6000).state,'off-route')
 assert.equal(step(nav,'ab',.8,10000).events[0].type,'rejoined')
})
test('No fabricated steps during signal loss or recovery',()=>{
 const nav=start()
 step(nav,'ab',.2,0)
 assert.equal(nav.update(null,9000).state,'signal-lost')
 assert.deepEqual(step(nav,'cd',.6,25000).events,[])
})
test('Backtracking requires confirmation and rearms junction',()=>{
 const nav=start()
 step(nav,'cb',.3,0)
 assert.equal(step(nav,'ab',.9,5000).progress,17)
 assert.equal(step(nav,'ab',.7,6000).events[0].type,'backtrack')
 assert.equal(step(nav,'cb',.6,11000).events[0].type,'straight')
})
test('Arrival requires fresh consecutive fixes and stays latched until reset',()=>{
 const nav=start()
 step(nav,'cd',.85,0)
 assert.equal(nav.update(fix('cd',1,0),100).observed,false)
 assert.equal(step(nav,'cd',.9,1000).state,'on-route')
 step(nav,'cd',.93,1500)
 assert.equal(step(nav,'cd',.95,2000).events[0].type,'arrived')
 assert.deepEqual(step(nav,'cd',1,3000).events,[])
 nav.reset()
 assert.equal(step(nav,'ab',0,0).remaining,30)
})
test('Reject broken paths and distinguish same-zone requests',()=>{
 assert.throws(()=>start(['a','c']))
 assert.throws(()=>start(['a','b','a']))
 assert.equal(start(['a']).update(null,0).state,'same-zone')
})

test('Tied endpoint needs recent approach and three fresh observations',()=>{
 const nav=start()
 const tied=t=>nav.update({reason:'ambiguous'},t,{state:'live',accepted:true,point:{...points.d,timestamp:t}})
 assert.equal(tied(0).state,'waiting')
 step(nav,'cd',.5,1000)
 assert.equal(tied(2000).state,'on-route')
 assert.equal(tied(3000).state,'on-route')
 assert.equal(tied(4000).state,'arrived')
})
test('An adjoining branch near the junction does not immediately mean departure',()=>{
 const nav=start()
 step(nav,'ab',.9,0)
 for(let t=1000;t<=5000;t+=1000)assert.equal(step(nav,'be',.2,t).state,'on-route')
})

test('Terminal ties after loss require three new readings and prior approach',()=>{
 const nav=start()
 const tied=(t,edge='cd')=>nav.update({reason:'ambiguous',candidates:[edge]},t,
   {state:'live',accepted:true,point:{...points.d,timestamp:t}})
 step(nav,'ab',0,0)
 for(const t of [1000,2000,3000])assert.equal(tied(t).observed,false)
 step(nav,'cb',.5,4000)
 assert.equal(tied(13000,'ab').observed,false)
 assert.equal(tied(14000).observed,true)
 assert.equal(tied(15000).events.length,0)
 assert.equal(tied(16000).state,'arrived')
})
test('An uncertain projection overlapping the planned path cannot trigger a departure',()=>{
 const nav=start()
 step(nav,'ab',.7,0)
 for(const t of [1000,2000,3000]){
  const out=nav.update(fix('be',.5,t),t,{point:{x:10,y:-5},uncertainty:3})
  assert.equal(out.state,'on-route')
 }
})
