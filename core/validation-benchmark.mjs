import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {loadPilot,validatePilot} from './pilot-map.mjs'

const map=await loadPilot()
const base=validatePilot(map)
assert.ok(base.ok)
const affected=[]
let removed=0,removedWithoutOutage=0,missingPins=0
for(const [i,edge] of map.edges.entries()){
 if(!edge.open)continue
 const closed=structuredClone(map)
 closed.edges[i].open=false
 const report=validatePilot(closed)
 const lost=base.counts.reachable-report.counts.reachable
 if(lost)affected.push({edge:edge.name,lost})
 // Deleting a link is a different data defect from intentionally closing it.
 closed.edges.splice(i,1)
 const deleted=validatePilot(closed)
 assert.ok(deleted.errors.some(e=>e.code==='missing-link'),edge.name)
 removed++
 if(!lost)removedWithoutOutage++
}
for(const [i,place] of map.places.entries()){
 const copy=structuredClone(map)
 copy.places.splice(i,1)
 assert.ok(validatePilot(copy).errors.some(e=>e.code==='unexpected-anchor'&&e.items[0]===place.code))
 missingPins++
}
assert.deepEqual(validatePilot(map),base)
affected.sort((a,b)=>b.lost-a.lost)
const result={removed,removedWithoutOutage,missingPins,closuresLosingReachability:affected.length,affected}
console.log(result)
if(process.argv.includes('--write'))
 writeFileSync(new URL('./validation-closures.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
