// Shared gesture coordinates are relative to the unrotated viewport centre.
function mapGestures(map,{stop,move,wheel,pick}){
 const pointers=new Map()
 let origin,place,turning=false,dragged=false
 // Wait briefly before selecting a pin or dismissing a sheet.
 let pending
 function cancelTap(){
  if(pending)clearTimeout(pending.timer)
  pending=null
 }
 function tap(e){
  const anchor=point(e),kind=e.pointerType
  const radius=kind==='touch'?28:10
  if(pending&&pending.kind===kind&&Math.hypot(anchor.x-pending.x,anchor.y-pending.y)<=radius){
   cancelTap()
   wheel(anchor,1.8,320)
   return
  }
  cancelTap()
  const selected=place
  pending={...anchor,kind,timer:setTimeout(()=>{
   pending=null
   if(selected)pick(selected)
   else map.dispatchEvent(new Event('meridian:backgroundtap'))
  },280)}
 }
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
  cancelTap()
  const delta=(e.deltaY||e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1)
  if(e.shiftKey){stop();rotate(delta*.004)}
  else wheel(point(e),Math.exp(-Math.max(-.65,Math.min(.65,delta*(e.ctrlKey?.009:.0025)))))
 },{passive:false})
 map.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return
  stop()
  if(pointers.size||e.shiftKey)cancelTap()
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
  cancelTap()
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
   if(e.type==='pointerup'&&!dragged)tap(e)
   else cancelTap()
   place=null
  }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(type,release)
 window.addEventListener('blur',()=>{cancelTap();pointers.clear();map.classList.remove('dragging')})
 window.addEventListener('pointerdown',e=>{if(pending&&!map.contains(e.target))cancelTap()},true)
 map.addEventListener('keydown',e=>{
  cancelTap()
  if(!e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  stop()
  rotate((e.key==='ArrowRight'?1:-1)*Math.PI/12)
 })
}

// Account for small screens without requiring desktop-sized labels on phones.
function mapDetail(svg,zoom,unit){
 const level=zoom*Math.min(1,Math.max(.6,unit))
 svg.classList.toggle('show-context',level>=.76)
 svg.classList.toggle('show-fine',level>=.94)
}

function rotateOffset(x,y,angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 return {x:x*c-y*s,y:x*s+y*c}
}

// The needle tracks the plan's original orientation, not geographic north.
function mapCompass(stop,rotate,setFrame){
 const button=document.createElement('button')
 button.type='button'
 button.id='mapCompassReset'
 button.hidden=true
 button.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" stroke="currentColor" stroke-opacity=".45" fill="none"/><g><path fill="#ff8079" d="M12 3 16 12 12 11 8 12Z"/><path fill="currentColor" d="M12 21 8 12 12 11 16 12Z"/></g></svg>'
 const needle=button.querySelector('g')
 document.querySelector('.tools').prepend(button)
 const label=()=>button.ariaLabel=document.documentElement.lang==='ar'?'استعادة اتجاه الخريطة الأصلي':'Reset map orientation'
 label()
 document.addEventListener('meridian:language',label)
 let heading=0
 button.onclick=()=>{
  stop()
  const initial=heading,start=performance.now()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function tick(now){
   const t=reduced?1:Math.min(1,Math.max(0,(now-start)/340))
   rotate(initial*(1-t)**3)
   setFrame(t<1?requestAnimationFrame(tick):0)
  }
  tick(start)
 }
 return angle=>{
  heading=Math.atan2(Math.sin(angle),Math.cos(angle))
  button.hidden=Math.abs(heading)<1e-6
  if(!button.hidden)needle.setAttribute('transform','rotate('+heading*180/Math.PI+' 12 12)')
 }
}
