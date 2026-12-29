// Screen-space offsets relative to the centre of the untransformed map.
function mapControls(map, selectRoom) {
  const pointers = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const phone=matchMedia('(max-width:720px) and (orientation:portrait)')
  const overview=()=>phone.matches?1.06:1
  let scale = overview(), x = 0, y = 0, frame = 0, target = scale
  let moved = false, origin, pinch
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  function render() {
    const w = map.clientWidth, h = map.clientHeight
    // Allow a little travel at fit, but keep part of the actual drawing visible.
    const unit = Math.min(w/880, h/630)
    const limit = (size, content) => Math.max(size*.16, content*scale/2 - size*.28)
    const dx = limit(w,880*unit), dy = limit(h,630*unit)
    x = clamp(x,-dx,dx)
    y = clamp(y,-dy,dy)
    if (map.firstElementChild)
      map.firstElementChild.style.transform = 'translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
  }
  function point(e) {
    const rect = map.getBoundingClientRect()
    return {x:e.clientX-rect.left-rect.width/2, y:e.clientY-rect.top-rect.height/2}
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    target = scale
  }
  function zoomTo(value, anchor, reset=false, focus=null) {
    cancelAnimationFrame(frame)
    target = clamp(value,1,5)
    const ratio = target/scale
    const tx = focus ? focus.x : reset ? 0 : anchor.x-(anchor.x-x)*ratio
    const ty = focus ? focus.y : reset ? 0 : anchor.y-(anchor.y-y)*ratio
    const before = {scale,x,y}, start = performance.now()
    function animate(now) {
      const t = reduced.matches ? 1 : 1-Math.pow(1-clamp((now-start)/(focus?360:150),0,1),3)
      scale = before.scale+(target-before.scale)*t
      x = before.x+(tx-before.x)*t
      y = before.y+(ty-before.y)*t
      render()
      frame = t<1 ? requestAnimationFrame(animate) : 0
    }
    animate(start)
  }
  map.addEventListener('wheel', e=>{
    e.preventDefault()
    if (pointers.size) return
    const delta = e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1)
    const value = target*Math.exp(-clamp(delta*(e.ctrlKey ? .009 : .0025),-.65,.65))
    zoomTo(value,point(e),value<=1)
  },{passive:false})
  function pair() {
    const [a,b] = pointers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function baseline() {
    if (pointers.size===2) pinch={...pair(),scale,offsetX:x,offsetY:y}
    if (pointers.size===1) origin={...pointers.values().next().value,offsetX:x,offsetY:y}
    map.classList.toggle('dragging',pointers.size>0)
  }
  map.addEventListener('pointerdown',e=>{
    if (e.button!==0 || pointers.size>=2) return
    stop()
    moved = pointers.size>0
    pointers.set(e.pointerId,point(e))
    e.target.setPointerCapture(e.pointerId)
    baseline()
  })
  map.addEventListener('pointermove',e=>{
    if (!pointers.has(e.pointerId)) return
    const p = point(e)
    pointers.set(e.pointerId,p)
    if (pointers.size===2) {
      const centre = pair()
      scale = target = clamp(pinch.scale*centre.d/pinch.d,1,5)
      x = centre.x-(pinch.x-pinch.offsetX)*scale/pinch.scale
      y = centre.y-(pinch.y-pinch.offsetY)*scale/pinch.scale
    } else {
      const dx=p.x-origin.x, dy=p.y-origin.y
      if (!moved && Math.hypot(dx,dy)<5) return
      moved=true
      x=origin.offsetX+dx
      y=origin.offsetY+dy
    }
    render()
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    map.addEventListener(type,e=>{
      if(pointers.delete(e.pointerId)) baseline()
    })
  window.addEventListener('blur',()=>{pointers.clear();baseline()})
  map.addEventListener('click',e=>{
    const room=e.target.closest('.unit')
    if(room && !moved) selectRoom(+room.dataset.room)
  })
  new ResizeObserver(render).observe(map)
  return {render, zoom(factor){zoomTo(target*factor,{x:0,y:0},target*factor<=1)},
    focus(box,oldHeight){
      if(!phone.matches)return this.fit()
      const [a,b,w,h]=box
      const unit=Math.min(map.clientWidth/880,map.clientHeight/630)
      const z=clamp(Math.min(1.85,map.clientWidth/unit/(w+100),map.clientHeight/unit/(h+100)),1,5)
      y+=(oldHeight-map.clientHeight)/2
      zoomTo(z,null,false,{x:(480-a-w/2)*unit*z,y:(350-b-h/2)*unit*z})
    },
    fit(){zoomTo(overview(),{x:0,y:0},true)}}
}
