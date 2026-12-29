import test from 'node:test'
import assert from 'node:assert/strict'
import {scienceLandmark as landmark} from './landmarks.mjs'
import {createNavigation} from './navigation.mjs'
import {createRerouter} from './rerouting.mjs'

const points={S1:{x:0,y:0},hall:{x:0,y:15},s1:{x:0,y:30},math:{x:15,y:15},other:{x:15,y:30}}
const edges=[['S1','hall'],['hall','s1'],['hall','math'],['math','other'],['other','s1']]
 .map(([a,b])=>({a,b,name:a+b,open:true}))
const network={points,edges}
const nodes=['S1','hall','s1']
const match=(fraction,timestamp,edge='S1hall')=>({reason:'matched',point:{timestamp},edge,fraction})
const cues=out=>out.events.filter(e=>e.type==='landmark')

test('West lift and hall reverse sides on the return journey',()=>{
 for(const [a,node,b,left,right] of [['s1','liftWest','a','m1','m2'],['S1','hall','s1','admin','math']]){
  const forward=landmark(a,node,b,'straight'),reverse=landmark(b,node,a,'straight')
  assert.deepEqual(forward.references,[{id:left,side:'left'},{id:right,side:'right'}])
  assert.deepEqual(reverse.references,[{id:right,side:'left'},{id:left,side:'right'}])
  assert.match(forward.ar,/على يسارك/)
  assert.match(reverse.en,/on your right/)
 }
})
test('Courtyard approach, crossing and unknown anchors are distinct',()=>{
 assert.match(landmark('q1','m3','s4','straight').en,/on your left/)
 assert.match(landmark('s4','m3','q1','straight').ar,/يمينك/)
 assert.match(landmark('q1','m3','court','left').ar,/انعطف يسارًا عبر/)
 assert.match(landmark('d','csNorth','court','right').en,/Turn right through/)
 assert.equal(landmark('x','unknown','z','straight'),null)
 assert.equal(landmark('x','constructor','z','straight'),null)
})
test('East landmarks respect both sides of the passage and order',()=>{
 for(const [a,n,b,side] of [['e','csDoor','t2','left'],['csDoor','t2','E1','left'],
 ['s4','glass','eastCourt','right'],['q2','physics','s5','right'],['glass','eastCourt','q2','left']]){
  assert.equal(landmark(a,n,b,'straight').references[0].side,side)
  assert.notEqual(landmark(b,n,a,'straight').references[0].side,side)
 }
})
test('No distant, ambiguous, replayed or repeated hints; reset starts a new trip',()=>{
 const nav=createNavigation(network,nodes,{landmark})
 for(let i=0;i<2;i++){
  assert.equal(cues(nav.update(match(.1,0),0)).length,0)
  assert.equal(cues(nav.update({reason:'ambiguous'},1000)).length,0)
  assert.equal(cues(nav.update(match(.5,0),2000)).length,0)
  assert.equal(cues(nav.update(match(.5,3000),3000))[0].metres,7.5)
  assert.equal(cues(nav.update(match(.6,4000),4000)).length,0)
  assert.equal(cues(nav.update(null,15000)).length,0)
  nav.reset()
 }
})
test('A closure replaces the old cue with the new turn and leaves default navigation unchanged',()=>{
 const r=createRerouter(network,nodes,{landmark})
 const plain=createRerouter(network,nodes)
 assert.equal(cues(plain.update(match(.5,0),0).navigation).length,0)
 assert.equal(cues(r.update(match(.5,0),0).navigation)[0].action,'straight')
 r.setClosed(['halls1'])
 const out=r.update(match(.6,1000),1000)
 assert.equal(out.status,'rerouted')
 assert.deepEqual(out.change.waypoints,['hall','math','other','s1'])
 // A turn from the hall should use the new route, never the straight-ahead pair.
 const [replacement]=cues(out.navigation)
 assert.equal(replacement.action,'right')
 assert.match(replacement.ar,/باتجاه قسم الرياضيات/)
})
