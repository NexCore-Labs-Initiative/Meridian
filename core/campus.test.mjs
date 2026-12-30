import test from 'node:test'
import assert from 'node:assert/strict'
import {createCampus} from './campus.mjs'
import {virtualData,virtualCampus} from './virtual-campus.mjs'
import {createRerouter} from './rerouting.mjs'

test('Repeated codes are local, including nodes and edges',()=>{
 const c=virtualCampus()
 assert.equal(c.resolve('A:101'),'A:r1')
 assert.equal(c.resolve('B:101'),'B:r1')
 assert.throws(()=>c.resolve('101'))
 assert.throws(()=>c.resolve('D:101'))
 assert.equal(new Set(c.network.edges.map(e=>e.name)).size,c.network.edges.length)
 assert.equal(c.route('A:101','A:101').metres,0)
})
test('Registered coordinates, scale and connector lengths are metric',()=>{
 const c=virtualCampus()
 assert.deepEqual(c.network.points['B:e'],{x:112,y:0})
 assert.equal(c.route('A:E','B:W').metres,40)
 assert.equal(c.route('B:W','B:E').metres,40)
 assert.deepEqual(c.route('C:102','A:102').transfers.map(t=>t.edge),[':BC',':AB'])
})
test('A new building can be loaded without a pilot or a browser',()=>{
 const {buildings}=virtualData()
 const building=buildings[0]
 building.id='D'
 building.map.calibration={x:0,y:0,a:0,b:1}
 const campus=createCampus([building])
 assert.deepEqual(campus.network.points['D:e'],{x:0,y:32})
 assert.equal(campus.route('D:W','D:E').metres,32)
})
test('Closures and step-free selection apply across buildings',()=>{
 const c=virtualCampus()
 const route=opts=>c.route('A:102','C:102',opts)
 assert.deepEqual(route({stepFree:true}).transfers.map(t=>t.edge),[':AB-north',':BC-north'])
 assert.equal(route({closed:new Set([':AB'])}).transfers[0].edge,':AB-north')
 assert.equal(route({closed:new Set([':AB',':AB-north'])}),null)
 assert.equal(route({stepFree:true,closed:new Set([':BC-north'])}),null)
 assert.throws(()=>route({closed:new Set([':BAD'])}))
})
test('Mid-trip closure switches to the alternative, then reports no route',()=>{
 const c=virtualCampus()
 const plan=c.route('A:102','C:102')
 const onward=createRerouter(c.network,plan.nodes,{quality:true})
 const fix=timestamp=>({reason:'matched',point:{timestamp},edge:'A:j-r2',fraction:.5})
 onward.setClosed([':AB'])
 const out=onward.update(fix(1000),1000)
 assert.equal(out.change.reason,'closure')
 assert.ok(out.change.waypoints.includes('A:t'))
 assert.equal(out.change.waypoints.at(-1),'C:r2')
 onward.setClosed([':AB',':AB-north'])
 assert.equal(onward.update(fix(2000),2000).status,'unreachable')
})
test('Landmarks stay local and never bleed across an outdoor link',()=>{
 const {buildings,connectors}=virtualData()
 buildings[0].landmark=(a,node,b)=>({node,references:[{id:a+b}]})
 const c=createCampus(buildings,connectors)
 assert.equal(c.landmark('A:w','A:j','A:e','straight').references[0].id,'A:we')
 assert.equal(c.landmark('B:w','B:j','B:e','straight'),null)
 assert.equal(c.landmark('A:j','A:e','B:w','straight'),null)
})
test('Duplicate or reserved IDs and invalid registrations fail closed',()=>{
 const {buildings,connectors}=virtualData()
 assert.throws(()=>createCampus(buildings.concat(buildings[0]),connectors),/Duplicate building/)
 assert.throws(()=>createCampus([{...buildings[0],id:'A:B'}]),/Invalid local/)
 assert.throws(()=>createCampus([{...buildings[0],origin:[NaN,0]}]),/Invalid origin/)
 assert.throws(()=>createCampus(buildings,connectors.concat(connectors[0])),/duplicate-edge-name/)
})
test('Reject room shortcuts, missing doors and overlapping buildings',()=>{
 const {buildings,connectors}=virtualData()
 for(const to of ['B:101','D:W','A:W']){
  assert.throws(()=>createCampus(buildings,[{id:'bad',from:'A:E',to}]),/Expected doors/)
 }
 buildings[1].origin=[0,0]
 assert.throws(()=>createCampus(buildings,connectors),/duplicate-position/)
})
