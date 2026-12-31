// Offline experiment only. Measure residuals before matching to any corridor.
import {connect,registration} from './live.mjs'

const doors=['N1','N2','N3','S1','S2','S3']
const mean=values=>values.reduce((total,v)=>total+v,0)/values.length
function median(values){
 const sorted=values.slice().sort((a,b)=>a-b)
 const middle=Math.floor(sorted.length/2)
 return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2
}
const centre=points=>[0,1].map(axis=>median(points.map(p=>p[axis])))
const score=(points,[dx,dy]=[0,0])=>mean(points.map(([x,y])=>Math.hypot(x-dx,y-dy)))

function replay(data){
 if(data?.schema!=='meridian-science-ground-1'||!data.records||
    Object.keys(data.records).some(id=>!doors.includes(id)))throw Error('Unexpected survey format')
 const sessions=[]
 for(const id of doors){
  if(!Object.hasOwn(data.records,id))continue
  const point=data.points?.[id],samples=data.records[id]?.samples
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||
     !Array.isArray(samples))throw Error('Invalid survey session')
  const live=connect({points:new Map(),edges:[]},registration,{})
  const residuals=[]
  let first,last
  for(const sample of samples){
   const {lat,lon,accuracy,timestamp}=sample??{}
   if(![lat,lon,accuracy,timestamp].every(Number.isFinite)||Math.abs(lat)>90||
      Math.abs(lon)>180||accuracy<=0||timestamp<last)throw Error('Invalid survey reading or order')
   first??=timestamp
   last=timestamp
   const {px,py}=live.observe({timestamp,coords:{latitude:lat,longitude:lon,accuracy}},timestamp,false)
   if(px===undefined)continue
   const scale=registration.metresPerPixel
   residuals.push([(px-point[0])*scale,(point[1]-py)*scale])
  }
  if(residuals.length<3)throw Error('Insufficient accepted positions')
  sessions.push({id,point,first,last,count:samples.length,residuals,bias:centre(residuals)})
 }
 return sessions
}

// Each entrance has one vote regardless of the number of accepted updates.
function compare(sessions,fit){
 const rows=sessions.map(session=>{
  const {id,count,residuals,bias:[right,up]}=session
  return {id,count,accepted:residuals.length,right,up,before:score(residuals),after:score(residuals,fit(session))}
 })
 return {rows,before:mean(rows.map(r=>r.before)),after:mean(rows.map(r=>r.after)),
  improved:rows.filter(r=>r.after<r.before).length}
}

export function analyzeBias(current,prior){
 const sessions=replay(current)
 if(sessions.length<3)throw Error('At least three entrances required')
 const spatial=compare(sessions,test=>centre(sessions.filter(s=>s.id!==test.id).map(s=>s.bias)))
 // Diagnostic only. This uses the recorded side, which a live fix may not establish.
 const side=({id})=>id[0]
 const grouped=sessions.every(s=>sessions.filter(t=>side(t)===side(s)).length>=3)
  ?compare(sessions,test=>centre(sessions.filter(s=>s.id!==test.id&&side(s)===side(test)).map(s=>s.bias)))
  :undefined
 if(!prior)return {spatial,grouped}
 const previous=replay(prior)
 if(Math.max(...previous.map(p=>p.last))>=Math.min(...sessions.map(s=>s.first)))
  throw Error('Overlapping sessions')
 for(const {id,point} of sessions){
  if(point.some((v,i)=>v!==prior.points?.[id]?.[i]))throw Error('Changed reference')
 }
 const shared=sessions.filter(s=>previous.some(p=>p.id===s.id))
 if(!shared.length)throw Error('No shared entrances')
 const temporal=compare(shared,s=>{
  const p=previous.find(row=>row.id===s.id)
  return p.bias
 })
 // Stronger check: test only doors absent from the earlier survey.
 const unseen=sessions.filter(s=>!shared.includes(s)&&previous.some(p=>side(s)===side(p)))
 const transfer=unseen.length?compare(unseen,s=>{
  const training=previous.filter(p=>side(p)===side(s))
  return centre(training.map(p=>p.bias))
 }):undefined
 return {spatial,grouped,temporal,transfer}
}
