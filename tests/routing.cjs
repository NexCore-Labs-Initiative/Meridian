const assert = require('node:assert/strict')
const graph = require('../docs/phase04/MAB-02/building')
const routesFrom = require('../docs/phase04/MAB-02/routing')
const doors = [...graph.points.keys()].filter(key => /^(A|LAB)-/.test(key))
assert.equal(doors.length,14)
let count = 0
for (const stepFree of [true,false]) for (const outage of [true,false]) {
  const closed = new Set(outage ? ['lift'] : [])
  const allowed = graph.edges.filter(e=>!(outage && e.kind==='lift' || stepFree && e.kind==='stairs'))
  for (const start of graph.starts) {
    // Independent shortest-distance reference via repeated relaxation.
    const d = Object.fromEntries([...graph.points.keys()].map(k=>[k, Infinity]))
    d[start] = 0
    for (let i=1;i<graph.points.size;i++) for (const {a,b,cost} of allowed) {
      d[b]=Math.min(d[b],d[a]+cost)
      d[a]=Math.min(d[a],d[b]+cost)
    }
    const solve = routesFrom(graph,start,{stepFree,closed})
    for (const end of doors) {
      count++
      const path=solve(end)
      if (!Number.isFinite(d[end])) { assert.equal(path,null); continue }
      assert.equal(path.cost,d[end])
      assert.equal(path.nodes[0],start)
      assert.equal(path.nodes.at(-1),end)
      path.links.forEach((e,i)=>{
        assert.ok(allowed.includes(e))
        assert.deepEqual([e.a,e.b].sort(),path.nodes.slice(i,i+2).sort())
      })
    }
  }
}
const fromPark=routesFrom(graph,'parking')
assert.equal(fromPark('A-204').metres,86.7)
assert.equal(fromPark('A-201').metres,82.2)
assert.equal(fromPark('parking').metres,0)
assert.equal(fromPark('unknown'),null)
assert.equal(routesFrom(graph,'parking',{closed:new Set(['lift'])})('A-204').metres,134.7)
assert.equal(routesFrom(graph,'parking',{closed:new Set(['lift']),stepFree:true})('A-204'),null)
const blocked=new Set(['0:8/0:9'])
assert.ok(routesFrom(graph,'parking',{closed:blocked})('A-106').metres>fromPark('A-106').metres)
assert.throws(()=>routesFrom(graph,'unknown'))
const unverified={...graph,edges:graph.edges.map(e=>e.a==='parking'?{...e,stepFree:undefined}:e)}
assert.equal(routesFrom(unverified,'parking',{stepFree:true})('A-104'),null)
console.log(count+' route cases passed, plus regression checks')
