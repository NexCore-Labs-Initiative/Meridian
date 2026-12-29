// Test fixture only. The estimator never receives the simulated path or ground truth.
export function simulatedMotion(seed){
 let state=(seed^0x9e3779b9)>>>0
 const random=()=>{
  state^=state<<13
  state^=state>>>17
  state^=state<<5
  return (state>>>0)/4294967296
 }
 // Diffuse neighbouring trip seeds before sampling persistent biases.
 for(let i=0;i<8;i++)random()
 const signed=()=>2*random()-1
 // Persistent phone orientation and stride calibration errors plus per-frame noise.
 const bias=8*signed(),scale=1+.08*signed()
 let previous
 return (truth,timestamp)=>{
  const start=previous
  previous={...truth,timestamp}
  if(!start)return null
  const x=truth.x-start.x,y=truth.y-start.y
  const metres=Math.hypot(x,y)
  const heading=Math.atan2(x,y)*180/Math.PI+bias+15*signed()
  const strideDistance=Math.max(0,metres*scale*(1+.12*signed())+.05*signed())
  if(random()<.01)return null
  return {start:start.timestamp,timestamp,heading,metres:strideDistance}
 }
}
