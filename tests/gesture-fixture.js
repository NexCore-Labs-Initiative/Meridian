// Screen-space offsets relative to the centre of the untransformed map.
function mapControls(map, selectRoom) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const phone=matchMedia('(max-width:720px) and (orientation:portrait)')
  const overview=()=>phone.matches?1.06:1
  let scale = overview(), x = 0, y = 0, frame = 0, target = scale
  let angle=0
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const updateCompass=mapCompass(stop,next=>{
    const offset=rotateOffset(x,y,next-angle)
    x=offset.x
    y=offset.y
    angle=next
    render()
  },id=>frame=id)
  function render() {
    updateCompass(angle)
    const w = map.clientWidth, h = map.clientHeight
    // Allow a little travel at fit, but keep part of the actual drawing visible.
    const unit = Math.min(w/880, h/630)
    mapDetail(map,scale,unit)
    const offset=rotateOffset(x,y,-angle)
    const bounded=rotateOffset(clamp(offset.x,-400*unit*scale,400*unit*scale),
      clamp(offset.y,-280*unit*scale,280*unit*scale),angle)
    x=bounded.x
    y=bounded.y
    if (map.firstElementChild)
      map.firstElementChild.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'rad) scale('+scale+')'
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    target = scale
  }
  function zoomTo(value, anchor, reset=false, focus=null, duration=150) {
    cancelAnimationFrame(frame)
    target = clamp(value,.65,6)
    const ratio = target/scale
    const tx = focus ? focus.x : reset ? 0 : anchor.x-(anchor.x-x)*ratio
    const ty = focus ? focus.y : reset ? 0 : anchor.y-(anchor.y-y)*ratio
    const before = {scale,x,y,angle:Math.atan2(Math.sin(angle),Math.cos(angle))}, start = performance.now()
    function animate(now) {
      const t = reduced.matches ? 1 : 1-Math.pow(1-clamp((now-start)/(focus?360:duration),0,1),3)
      if(reset||focus)angle=before.angle*(1-t)
      scale = before.scale+(target-before.scale)*t
      x = before.x+(tx-before.x)*t
      y = before.y+(ty-before.y)*t
      render()
      frame = t<1 ? requestAnimationFrame(animate) : 0
    }
    animate(start)
  }
  mapGestures(map,{
    stop,
    pick:data=>selectRoom(+data.room),
    wheel:(anchor,factor,duration)=>zoomTo(target*factor,anchor,false,null,duration),
    move(from,to,ratio,turn){
      const next=clamp(scale*ratio,.65,6)
      const delta=rotateOffset(from.x-x,from.y-y,turn)
      x=to.x-delta.x*next/scale
      y=to.y-delta.y*next/scale
      angle+=turn
      scale=target=next
      render()
    }
  })
  new ResizeObserver(render).observe(map)
  return {render, zoom(factor){zoomTo(target*factor,{x:0,y:0},false)},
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
