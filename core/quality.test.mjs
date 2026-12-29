import test from 'node:test'
import assert from 'node:assert/strict'
import {qualityPlanner} from './quality.mjs'
import {createRerouter} from './rerouting.mjs'

function fixture(depth=3,scale=1){
 const xy=(x,y)=>({x:x*scale,y:y*scale})
 const points={S:xy(0,0),T:xy(10,0),A:xy(5,3.5),B:xy(2,-depth),C:xy(8,-depth)}
 const edges=['SA','AT','SB','BC','CT'].map(name=>({
  a:name[0],b:name[1],name,open:true,stepFree:name!=='BC'
 }))
 return {points,edges}
}
const short=['S','A','T'],simple=['S','B','C','T']
test('A modest distance premium can remove a turn without inflating walking metres',()=>{
 const q=qualityPlanner(fixture(),'T')
 const route=q.from('S')
 assert.deepEqual(route.nodes,simple)
 assert.equal(route.turns,0)
 assert.equal(q.evaluate(short).turns,1)
 assert.ok(route.metres>route.minimum && route.metres<=route.minimum*1.1)
 assert.equal(route.minimum,q.evaluate(short).metres)
 assert.equal(route.score,route.metres)
})
test('Distance ceilings reject appealing but long alternatives',()=>{
 // 3.14 still gives two bends under 60 degrees.
 for(const network of [fixture(3.14),fixture(3,12)]){
  const result=qualityPlanner(network,'T').from('S')
  assert.deepEqual(result.nodes,short)
  assert.equal(result.examined,1)
 }
})
test('A known landmark breaks ties at a turn without rewarding extra straight pins',()=>{
 const g=fixture()
 g.points.B={x:5,y:-3.5}
 g.edges=g.edges.slice(0,3).concat({name:'BT',a:'B',b:'T',open:true})
 const landmark=(_,node)=>node==='B'
 const q=qualityPlanner(g,'T',{landmark})
 assert.equal(q.from('S').marked,1)
 assert.deepEqual(q.from('S').nodes,['S','B','T'])
 assert.equal(q.evaluate(short).unmarked,1)
})
test('Closures, uncertified edges and disconnected destinations',()=>{
 const g=fixture()
 for(const opts of [{closed:new Set(['BC'])},{stepFree:true}]){
  const q=qualityPlanner(g,'T',opts)
  assert.deepEqual(q.from('S').nodes,short)
  assert.equal(q.fromEdge('BC',.5),null)
  assert.throws(()=>q.evaluate(simple))
 }
 g.edges[0].open=false
 assert.equal(qualityPlanner(g,'T',{stepFree:true}).from('S'),null)
})
test('Same destination, invalid starts and fractions',()=>{
 const q=qualityPlanner(fixture(),'S')
 assert.equal(q.from('S').metres,0)
 assert.throws(()=>q.from('missing'))
 assert.throws(()=>q.fromEdge('SA',1.01))
 assert.throws(()=>q.evaluate(['S','A','S']))
})
test('Quality reroute respects the matched fraction and invalidates the closed route',()=>{
 const g=fixture()
 const r=createRerouter(g,short,{quality:true})
 assert.deepEqual(r.initialPlan.nodes,simple)
 r.setClosed(['BC'])
 const m={reason:'matched',edge:'SB',fraction:.25,point:{timestamp:1}}
 const result=r.update(m,1)
 assert.equal(result.status,'rerouted')
 assert.deepEqual(result.change.waypoints,short)
 const distance=.25*Math.hypot(2,3)+2*Math.hypot(5,3.5)
 assert.ok(Math.abs(result.navigation.remaining-distance)<1e-8)
 assert.ok(Math.abs(result.change.metres-distance)<1e-8)
})
