import {createTracker} from './position.mjs'

// Local east/north metres. Motion is displacement since the previous frame,
// with heading in degrees clockwise from north. No map or destination input.
export function createFusionTracker(){
 const gps=createTracker()
 let point,variance,lastFix,resumeAt,started
 function clear(){started=false;point=undefined;variance=0;resumeAt=-Infinity;lastFix=-Infinity}
 clear()
 function update(sample,now,motion){
  const base=sample?gps.update(sample,now):gps.tick(now)
  const dt=point?(now-point.timestamp)/1000:0
  const usable=point && dt>0 && dt<=2 && motion?.start===point.timestamp &&
   motion.timestamp===now && Number.isFinite(motion.heading) && Math.abs(motion.heading)<=360 &&
   Number.isFinite(motion.metres) && motion.metres>=0 && motion.metres<=3*dt
  const fresh=base.accepted && sample.timestamp===now
  // After matcher memory expires, use absolute fixes for one relocalization window.
  if(fresh && Number.isFinite(lastFix) && now-lastFix>=8000)resumeAt=now+8000
  if(!usable || now-lastFix>15000 || base.state!=='live' ||
     (base.accepted && (!fresh || sample.accuracy<=1))){
   started=false
   point=undefined
   if(fresh){
    point={...base.point}
    variance=base.uncertainty**2
    lastFix=now
   }
   return base
  }
  const radians=motion.heading*Math.PI/180
  point={x:point.x+motion.metres*Math.sin(radians),y:point.y+motion.metres*Math.cos(radians),timestamp:now}
  variance+=.04*dt+(.35*motion.metres)**2
  if(fresh){
   // Weight raw observations only after the GPS tracker's age and jump checks.
   const gain=Math.max(.1,variance/(variance+sample.accuracy**2))
   point.x+=gain*(sample.x-point.x)
   point.y+=gain*(sample.y-point.y)
   variance=(1-gain)**2*variance+gain**2*sample.accuracy**2
   lastFix=now
  }
  // Predicted positions are diagnostic only. Never mark a missing fix as accepted.
  // Keep the independent position window as a conservative navigation anchor.
  const moving=motion.metres/dt>0.3
  // If the walker stopped during an outage, don't drift around a junction
  // on residual heading noise. Re-enable blending only after renewed movement.
  if(fresh && now<resumeAt)started=false
  else started ||= moving
  if(fresh && !started)return base
  // Stronger absolute fixes need less inertial correction.
  const weight=fresh ? Math.min(1,sample.accuracy/8)*(moving ? 0.5 : 0.6) : 1
  const output={x:base.point.x+weight*(point.x-base.point.x),
   y:base.point.y+weight*(point.y-base.point.y),timestamp:now}
  return {...base,point:output,moving,uncertainty:Math.max(base.uncertainty,Math.sqrt(variance)),predicted:!fresh}
 }
 return {update,reset(){gps.reset();clear()}}
}
