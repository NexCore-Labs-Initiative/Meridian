import {localPlane} from './position.mjs'

// Fixed scale and rigid registration against four exterior facade points.
// The middle pair is reserved for verification. No device fixes in this model.
export const registration=Object.freeze({
 lat:23.591847113,lon:58.167898015,x:537,y:307,metresPerPixel:20/66,
 rotation:-0.007118406
})

export function alignedPlane(reference){
 const plane=localPlane(reference)
 const angle=reference.rotation??0
 if(!Number.isFinite(angle))throw RangeError('Invalid rotation')
 const c=Math.cos(angle),s=Math.sin(angle)
 return {
  fromFix(fix){
   const {x,y,...meta}=plane.fromFix(fix)
   return {...meta,x:c*x+s*y,y:c*y-s*x}
  },
  toFix({x,y,...meta}){
   return plane.toFix({...meta,x:c*x-s*y,y:s*x+c*y})
  }
 }
}

// Quarantine the first observation after startup or signal loss. An isolated
// outlier must not seed the smoother or block the next plausible positions.
export function acquisition(){
 let pending,last=-Infinity,seen=-Infinity
 function reset(){pending=null;last=seen=-Infinity}
 function check(sample,now){
  const {x,y,timestamp,accuracy}=sample
  if(![x,y,timestamp,accuracy,now].every(Number.isFinite)||accuracy<=0||accuracy>20||
    timestamp>now||now-timestamp>=8000)return 'reject'
  if(timestamp<=seen)return 'ignore'
  seen=timestamp
  if(timestamp-last>=8000){
   if(pending){
    const dt=timestamp-pending.timestamp
    if(dt<500)return 'wait'
    const distance=Math.hypot(x-pending.x,y-pending.y)
    if(dt>=8000||distance>Math.min(10,pending.accuracy+accuracy)+3*dt/1000)pending=null
   }
   if(!pending){pending=sample;return 'wait'}
   pending=null
  }
  return 'accept'
 }
 return {check,reset,commit(timestamp){last=timestamp}}
}
