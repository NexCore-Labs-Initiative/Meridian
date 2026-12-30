import test from 'node:test'
import assert from 'node:assert/strict'
import {validateMap} from './map-validation.mjs'

function fixture(){
 return {
  points:{a:[0,0],b:[4,0],c:[4,4]},
  edges:[{a:'a',b:'b',name:'ab',open:true,cost:4,horizontal:4,stepFree:true},
         {a:'b',b:'c',name:'bc',open:true,cost:4,horizontal:4,stepFree:true}],
  places:[{code:'IN',node:'a',type:'door'},{code:'Q',node:'c',type:'room'}],
  labGroups:{Q:[17]},walls:[[[1,1],[3,1]]]
 }
}
test('A connected map passes without mutating the input',()=>{
 const map=fixture(),copy=structuredClone(map)
 const report=validateMap(map)
 assert.equal(report.ok,true)
 assert.equal(report.counts.reachable,1)
 assert.deepEqual(report.warnings,[])
 assert.deepEqual(map,copy)
})
const faults={
 'invalid-point':m=>m.points.a=[Infinity,1],
 'duplicate-position':m=>m.points.c=m.points.a,
 'self-loop':m=>m.edges[0].b='a',
 'duplicate-edge-name':m=>m.edges[1].name='ab',
 'missing-endpoint':m=>m.edges[1].b='absent',
 'duplicate-link':m=>m.edges.push({...m.edges[0],name:'ba',a:'b',b:'a'}),
 'invalid-length':m=>m.edges[0].cost=0,
 'invalid-edge':m=>m.edges[0].open='yes',
 'duplicate-code':m=>m.places.push({...m.places[1]}),
 'missing-place-node':m=>m.places[1].node='absent',
 'invalid-zone':m=>m.labGroups.IN=[19],
 'duplicate-lab':m=>m.labGroups.Q.push(17),
 'isolated-node':m=>m.points.d=[8,8],
 'invalid-wall':m=>m.walls.push([[1,2],[1,2]]),
 'wall-contact':m=>m.walls.push([[2,-1],[2,1]]),
 'overlap':m=>m.points.c=[2,0]
}
for(const [code,mutate] of Object.entries(faults))test('Reject '+code,()=>{
 const m=fixture()
 mutate(m)
 const report=validateMap(m)
 assert.equal(report.ok,false)
 assert.ok(report.errors.some(e=>e.code===code))
})
test('Closed links do not count toward reachability',()=>{
 const m=fixture()
 m.edges[1].open=false
 const {counts,errors}=validateMap(m)
 assert.equal(counts.reachable,0)
 assert.equal(counts.components,2)
 assert.ok(errors.some(e=>e.code==='unreachable'&&e.items.join()==='IN,Q'))
})
test('Crossings and T junctions need a shared node in both projections',()=>{
 for(const y of [0,2]){
  const m=fixture()
  m.points.d=[2,-2]
  m.points.e=[2,y]
  m.edges.push({name:'de',a:'d',b:'e',open:true,cost:y+2,horizontal:y+2})
  m.planPoints=m.points
  const hits=validateMap(m).errors.filter(e=>e.code==='missing-junction')
  assert.deepEqual(hits.map(e=>e.items[0]),['sketch','drawing'])
 }
})
test('A solid wall with a doorway leaves the walkable opening clear',()=>{
 const m=fixture()
 m.walls=[[[2,-2],[2,-1]],[[2,1],[2,2]]]
 assert.equal(validateMap(m).ok,true)
})
test('Reviewed topology catches a shortcut even with full reachability',()=>{
 const m=fixture()
 m.walls=[[[1,3],[2,3]]]
 const cost=Math.hypot(4,4)
 m.edges.push({a:'a',b:'c',name:'ac',cost,horizontal:cost,open:true})
 const report=validateMap(m,{chains:[['a','b','c']],strict:true})
 assert.equal(report.counts.reachable,1)
 assert.deepEqual(report.errors.map(e=>e.code),['unreviewed-link'])
})
test('Missing wall evidence and unknown accessibility are warnings',()=>{
 const m=fixture()
 delete m.walls
 delete m.edges[1].stepFree
 const report=validateMap(m)
 assert.equal(report.ok,true)
 assert.deepEqual(report.warnings.map(w=>w.code),['walls-not-checked','step-free-unknown'])
})
test('Invalid map containers fail closed',()=>{
 for(const value of [null,{},[],{points:[],edges:[],places:[]}])assert.equal(validateMap(value).ok,false)
})
