import test from 'node:test'
import assert from 'node:assert/strict'
import {createRerouter} from './rerouting.mjs'

const xy=(x,y)=>({x,y})
const points={A:xy(-10,0),B:xy(0,0),C:xy(20,0),D:xy(0,20),E:xy(20,20),F:xy(0,40)}
const edges=['AB','BC','BD','DE','EC','DF'].map(name=>({name,a:name[0],b:name[1],open:true,stepFree:name!=='EC'}))
const network={points,edges}
const start=opts=>createRerouter(network,['A','B','C'],opts)
const fix=(edge,fraction,timestamp)=>({edge,fraction,reason:'matched',point:{timestamp}})
const feed=(r,id,f,t)=>r.update(fix(id,f,t),t)
function depart(r,id='BD'){
 feed(r,'AB',.9,0)
 feed(r,id,.25,4000)
 feed(r,id,.3,5000)
 return feed(r,id,.35,6000)
}
test('Confirmed wrong turn starts at the matched fraction and preserves destination',()=>{
 const r=start(),out=depart(r)
 assert.equal(out.status,'rerouted')
 assert.deepEqual(out.change.waypoints,['B','C'])
 assert.equal(out.change.metres,27)
 assert.equal(out.navigation.remaining,27)
 assert.equal(feed(r,'BD',.2,8000).navigation.remaining,24)
 assert.equal(feed(r,'BC',.9,18000).status,'tracking')
 feed(r,'BC',.95,19000)
 assert.equal(feed(r,'BC',1,20000).status,'finished')
 assert.equal(feed(r,'DE',.5,25000).status,'finished')
})
test('Farther exit wins when it gives the shortest complete walk',()=>{
 const r=start()
 feed(r,'DE',.1,0)
 feed(r,'DE',.15,1000)
 const out=feed(r,'DE',.2,2000)
 assert.deepEqual(out.change.waypoints,['E','C'])
 assert.equal(out.change.metres,36)
})
test('No reroute from a spike, a tie, a replay or an outage',()=>{
 const r=start()
 feed(r,'BD',.3,1000)
 for(const m of [null,{reason:'ambiguous'},fix('BD',.5,1000),fix('BD',.6,500)]){
  assert.equal(r.update(m,2000).change,null)
 }
 assert.equal(feed(r,'BD',.45,13000).change,null)
 assert.equal(feed(r,'BC',.25,16000).change,null)
})
test('Closure waits for usable evidence and recalculates without using blocked links',()=>{
 const r=start()
 r.setClosed(['BC'])
 assert.equal(feed(r,'BC',.5,0).status,'awaiting-fix')
 assert.equal(r.update(null,1000).status,'awaiting-fix')
 const out=feed(r,'AB',.5,2000)
 assert.equal(out.change.reason,'closure')
 assert.deepEqual(out.change.waypoints,['B','D','E','C'])
 assert.equal(out.change.metres,65)
 assert.throws(()=>r.setClosed(['bad']))
})
test('No path is reported explicitly, recovery uses a new tree',()=>{
 const r=start()
 r.setClosed(['BC','EC'])
 assert.equal(feed(r,'AB',.5,1000).status,'unreachable')
 r.setClosed([])
 assert.deepEqual(feed(r,'AB',.6,2000).change.waypoints,['B','C'])
})
test('Step-free mode excludes non-certified exits',()=>{
 const r=start({stepFree:true})
 r.setClosed(['BC'])
 assert.equal(feed(r,'AB',.5,0).status,'unreachable')
})
test('Repeated detours are debounced and a return cancels the pending change',()=>{
 const r=start()
 depart(r)
 feed(r,'DE',.3,8000)
 feed(r,'DE',.4,9000)
 assert.equal(feed(r,'DE',.5,10000).status,'cooldown')
 assert.equal(feed(r,'BD',.8,13000).change,null)
 assert.equal(feed(r,'BD',.6,15000).change,null)
})
test('Same zone and invalid routes',()=>{
 assert.equal(createRerouter(network,['A']).update(null,0).status,'finished')
 assert.throws(()=>createRerouter(network,['A','C']))
})

test('Delayed or invalid fixes cannot restart a blocked route',()=>{
 const r=start()
 r.setClosed(['BC'])
 assert.equal(r.update(fix('AB',.5,0),8000).status,'awaiting-fix')
 assert.equal(feed(r,'AB',1.5,9000).status,'awaiting-fix')
 assert.equal(feed(r,'AB',.4,10000).status,'rerouted')
 assert.equal(feed(r,'AB',.5,10000).status,'ignored')
})
test('Persistent second departure triggers a new route after cooldown',()=>{
 const r=start()
 depart(r)
 for(const t of [8000,9000,10000,11000,12000,13000])
  assert.equal(feed(r,'DE',.4,t).change,null)
 assert.equal(feed(r,'DE',.4,14000).status,'rerouted')
})

test('Deferral near a junction is bounded for persistent fresh fixes',()=>{
 const r=start()
 const update=t=>r.update(fix('BD',.95,t),t,{uncertainty:2,point:{x:0,y:19}})
 update(0)
 update(1000)
 for(let t=2000;t<7000;t+=1000)assert.equal(update(t).status,'awaiting-fix')
 assert.equal(update(7000).status,'rerouted')
})
