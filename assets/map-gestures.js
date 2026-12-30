// Shared gesture coordinates are relative to the unrotated viewport centre.
function mapGestures(map,{stop,move,wheel,pick}){
 const pointers=new Map()
 let origin,place,turning=false,dragged=false
 function point(e){
  const r=map.getBoundingClientRect()
  return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
 }
 function pair(){
  const [a,b]=pointers.values()
  if(!b)return a
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}
 }
 function rotate(angle){
  const center={x:0,y:0}
  move(center,center,1,angle)
 }
 map.addEventListener('wheel',e=>{
  e.preventDefault()
  if(pointers.size)return
  const delta=(e.deltaY||e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1)
  if(e.shiftKey){stop();rotate(delta*.004)}
  else wheel(point(e),Math.exp(-Math.max(-.65,Math.min(.65,delta*(e.ctrlKey?.009:.0025)))))
 },{passive:false})
 map.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return
  stop()
  if(!pointers.size){
   origin=point(e)
   turning=e.shiftKey
   dragged=turning
   place=e.target.closest('.pin,.unit')?.dataset
  }else{dragged=true;turning=false}
  pointers.set(e.pointerId,point(e))
  map.setPointerCapture(e.pointerId)
 })
 map.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return
  const p=point(e)
  if(!dragged&&Math.hypot(p.x-origin.x,p.y-origin.y)<5)return
  dragged=true
  map.classList.add('dragging')
  const before=pair()
  pointers.set(e.pointerId,p)
  const after=pair()
  if(turning)rotate((after.x-before.x)*Math.PI/180)
  else if(pointers.size===2)move(before,after,after.d/before.d,after.angle-before.angle)
  else move(before,after,1,0)
 })
 function release(e){
  if(!pointers.delete(e.pointerId))return
  if(!pointers.size){
   map.classList.remove('dragging')
   if(e.type==='pointerup'&&!dragged&&place)pick(place)
   place=null
  }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(type,release)
 window.addEventListener('blur',()=>{pointers.clear();map.classList.remove('dragging')})
 map.addEventListener('keydown',e=>{
  if(!e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  stop()
  rotate((e.key==='ArrowRight'?1:-1)*Math.PI/12)
 })
}

function rotateOffset(x,y,angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 return {x:x*c-y*s,y:x*s+y*c}
}
