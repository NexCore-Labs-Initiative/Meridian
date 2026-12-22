const assert=require('node:assert/strict')
const nav=require('../docs/phase04/MAB-02/navigation')
const graph=require('../docs/phase04/MAB-02/building')
let count=0
for(const start of graph.starts)for(const dest of graph.points.keys()){
  if(!/^(A|LAB)-/.test(dest))continue
  for(const stepFree of [false,true])for(const closure of [false,true]){
    const trip=nav.create(start,dest)
    let state=trip.update({stepFree,closed:new Set(closure?['lift']:[])})
    count++
    if(!state.path){
      assert.ok(closure&&stepFree&&graph.points.get(dest).floor===1)
      assert.equal(state.eta,null)
      continue
    }
    let steps=0
    while(!state.arrived){
      const before=state
      state=trip.move(state.path.nodes[1])
      assert.ok(++steps<50)
      assert.ok(state.eta<before.eta)
      assert.ok(!state.changed)
      if(stepFree)assert.ok(!state.path.links.some(e=>e.kind==='stairs'))
    }
    assert.equal(state.here,dest)
    assert.equal(state.eta,0)
  }
}
const trip=nav.create('parking','A-204')
assert.equal(trip.update().eta,98)
trip.move('south')
trip.move('0:8')
assert.throws(()=>trip.move('A-204'))
let s=trip.move('0:9')
assert.equal(s.changed,true)
assert.equal(s.path.nodes[0],'0:9')
assert.equal(s.path.nodes.at(-1),'A-204')
assert.equal(nav.turn('south','0:8','0:7'),'right')
assert.equal(nav.turn('south','0:8','0:9'),'left')
assert.equal(nav.turn('0:8','0:9','0:8'),'back')
s=trip.update({stepFree:true,closed:new Set(['lift'])})
assert.equal(s.path,null)
assert.equal(s.here,'0:9')
s=trip.update({stepFree:true})
assert.equal(s.path.nodes[0],'0:9')
assert.ok(s.path.links.some(e=>e.kind==='lift'))
console.log(count,'navigation scenarios passed, including outage, timing and wrong-turn checks')
