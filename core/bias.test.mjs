import test from 'node:test'
import assert from 'node:assert/strict'
import {alignedPlane,registration as r} from './live.mjs'
import {analyzeBias} from './bias.mjs'

function survey(start=100000,values=[2,4,8,-2,-4,-8]){
 const plane=alignedPlane(r)
 const records={},points={}
 for(const [i,id] of ['N1','N2','N3','S1','S2','S3'].entries()){
  const x=i*10
  points[id]=[r.x+x/r.metresPerPixel,r.y]
  if(values[i]==null)continue
  records[id]={samples:Array.from({length:i+5},(_,j)=>{
   const timestamp=start+j*1000
   const {coords}=plane.toFix({x,y:values[i],accuracy:3,timestamp})
   return {lat:coords.latitude,lon:coords.longitude,accuracy:3,timestamp}
  })}
 }
 return {schema:'meridian-science-ground-1',points,records,notes:'private'}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6)

test('each entrance has equal weight and is excluded from its own fit',()=>{
 const {spatial,grouped}=analyzeBias(survey())
 near(spatial.before,14/3)
 near(spatial.rows[0].after,4)
 near(grouped.rows[0].after,4)
 near(grouped.rows[1].after,1)
 assert.equal(grouped.rows[0].accepted,4)
 assert.equal(grouped.improved,4)
})

test('shared and unseen entrances are disjoint and use only earlier training data',()=>{
 const {temporal,transfer}=analyzeBias(survey(),survey(0,[3,null,null,-1]))
 assert.deepEqual(temporal.rows.map(r=>r.id),['N1','S1'])
 assert.deepEqual(transfer.rows.map(r=>r.id),['N2','N3','S2','S3'])
 near(temporal.after,1)
 near(transfer.after,4)
})

test('reject overlaps, reference changes and missing data',()=>{
 assert.throws(()=>analyzeBias(survey(),survey()),/Overlapping/)
 const prior=survey(0)
 prior.points.N1[0]++
 assert.throws(()=>analyzeBias(survey(),prior),/reference/)
 const data=survey()
 data.records.N1.samples.length=2
 assert.throws(()=>analyzeBias(data),/Insufficient/)
 assert.throws(()=>analyzeBias(survey(0,[2,3])),/three/)
})

test('invalid readings and reversed time fail without exposing survey contents',()=>{
 for(const change of [{lat:99},{accuracy:NaN},{timestamp:1}]){
  const data=survey()
  Object.assign(data.records.N2.samples[2],change)
  assert.throws(()=>analyzeBias(data),/^Error: Invalid survey reading or order$/)
 }
})

test('output contains only aggregated residual metrics',()=>{
 const data=survey()
 const report=analyzeBias(data)
 assert.doesNotMatch(JSON.stringify(report),/private|lat"|lon"|timestamp|samples|notes|points/)
 assert.deepEqual(Object.keys(report.spatial.rows[0]),['id','count','accepted','right','up','before','after'])
})
