import {createFusionTracker} from './fusion.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// Require sustained, reasonably straight progress. One spike or a slow
// drift at a doorway is insufficient evidence for the fast response.
function walking(history){
 const start=history[0],end=history.at(-1)
 const seconds=(end.timestamp-start.timestamp)/1000
 if(history.length<3||seconds<3||(seconds<5&&history.some(p=>p.accuracy>5)))return false
 let travel=0
 for(let i=1;i<history.length;i++){
  const a=history[i-1],b=history[i]
  const step=distance(a,b)
  const speed=step*1000/(b.timestamp-a.timestamp)
  if(speed>3||speed<.3)return false
  travel+=step
 }
 const net=distance(start,end)
 return net>=.65*seconds&&net>=.85*travel
}

// Session-local GPS stage. The live acquisition gate handles signal loss.
export function createGpsFilter(){
 const tracker=createFusionTracker()
 let history=[],point,fastUntil=-Infinity
 function reset(){fastUntil=-Infinity;history=[];point=undefined;tracker.reset()}
 function update(sample,now){
  const last=history.at(-1)
  const dt=last?(sample.timestamp-last.timestamp)/1000:Infinity
  // Large uncertainty must not grant an indoor walker a large instantaneous jump.
  if(last&&dt>0&&dt<8&&distance(last,sample)>3*dt+Math.min(4,last.accuracy+sample.accuracy))
   return {accepted:false,reason:'jump'}
  const base=tracker.update(sample,now)
  if(!base.accepted)return base
  history=history.filter(p=>sample.timestamp-p.timestamp<=6000).slice(-15)
  history.push({...sample})
  if(!point||dt>=8||sample.accuracy<=1){
   point={...base.point}
   return base
  }
  const recent=history.filter(p=>sample.timestamp-p.timestamp<=4000)
  const moving=walking(recent)||walking(history)
  // Avoid pulling the walker backwards on stopping while the old GPS window drains.
  if(moving)fastUntil=sample.timestamp+12600
  const target=sample.timestamp<fastUntil?sample:base.point
  const gap=distance(target,point)
  // Time-based smoothing, with bounded extra lag for slow turns and starts.
  const gain=moving?1-Math.exp(-dt/(sample.accuracy>5?1.5:.7)):
   Math.max(1-Math.exp(-dt/3),gap?1-1.5/gap:0)
  point={x:point.x+gain*(target.x-point.x),y:point.y+gain*(target.y-point.y),timestamp:sample.timestamp}
  return {...base,point:{...point},uncertainty:Math.max(base.uncertainty,sample.accuracy,distance(point,sample))}
 }
 return {update,reset}
}
