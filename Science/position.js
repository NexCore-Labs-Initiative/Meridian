const labZone=n=>Object.keys(labGroups).find(zone=>labGroups[zone].includes(n))
let directionsLocation=false,alertTimer
function locationMessage(message=''){
 clearTimeout(alertTimer)
 $('locationAlert').textContent=message
 if(message)alertTimer=setTimeout(()=>{$('locationAlert').textContent=''},4200)
}
function updateLocationButton(){
 const button=$('locate'),center=$('recenter')
 const waiting=active&&!last&&(!issue||issue==='paused')
 button.hidden=!!last
 center.hidden=!last
 button.ariaPressed=String(active)
 button.classList.toggle('locating',waiting)
 button.classList.toggle('stale',!!issue&&!waiting)
 button.textContent=waiting?L('جارٍ تحديد موقعك… اضغط للإلغاء','Locating… Tap to cancel'):
  active?L('إيقاف التتبّع','Stop tracking'):L('موقعي','Locate')
 center.classList.toggle('tracking',following)
 center.classList.toggle('stale',!!issue)
 center.ariaLabel=following?L('إيقاف التتبّع','Stop tracking'):L('توسيط موقعي','Center on me')
}
let requestId=0
const aligned=window.MeridianLive?.alignedPlane?.(reference)
function projectFix({latitude,longitude,accuracy},estimate){
 const {lat,lon,x,y,metresPerPixel:s}=reference
 if(![latitude,longitude,accuracy].every(Number.isFinite)||accuracy<=0||accuracy>20)return null
 const local=aligned?.fromFix({coords:{latitude,longitude,accuracy}})
 const px=estimate?.px??(x+(local?.x??(longitude-lon)*111320*Math.cos(lat*Math.PI/180))/s)
 const py=estimate?.py??(y-(local?.y??(latitude-lat)*111320)/s)
 if(px<0||px>1045||py<0||py>529)return null
 const nearby=pins.map(p=>{
  const [u,v]=graph.points.get(p.node).xy
  return {...p,distance:Math.hypot(px-u,py-v)*s}
 }).sort((a,b)=>a.distance-b.distance)
 return {px,py,r:accuracy/s,nearby,accuracy}
}
// Live fixes are independent of the confirmed routing origin.
let active=false,following=false,watch=null,last=null,issue='',scanned='',expiry,animation
let displayPoint=null,bearing=null,compassAngle=null,compassTimer,orientationOn=false
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function clearScanOrigin(){
 scanned=''
 $('scanOrigin').hidden=true
}
function useStart(code,sign=''){
 list[0].value=code
 list[0].onchange()
 scanned=sign
 refreshPosition()
}
function stopSensors(){
 requestId++
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 watch=null
 clearTimeout(expiry)
 clearTimeout(compassTimer)
 window.removeEventListener('deviceorientationabsolute',orient)
 window.removeEventListener('deviceorientation',orient)
 orientationOn=false
 compassAngle=null
 bearing=null
}
function resetFix(){
 directionsLocation=false
 locationMessage()
 stopSensors()
 active=following=false
 cancelAnimationFrame(animation)
 last=displayPoint=null
 issue=''
 $('dot').replaceChildren()
 $('nearby').replaceChildren()
 $('around').open=false
 releaseTracking()
 refreshPosition()
}
function pauseCenter(){
 const wasFollowing=following
 following=false
 if(wasFollowing)updateLocationButton()
 cancelAnimationFrame(animation)
 if(last)displayPoint=last.point
 paintDot()
}
function paintDot(){
 if(!last||!displayPoint)return
 const [x,y]=displayPoint
 const scale=svg.getScreenCTM()?.a||1
 const stale=!!issue
 const angle=compassAngle??bearing
 const color=stale?'#8999ae':'#2580ef'
 const radius=Math.max(12,last.r*scale)
 $('dot').setAttribute('transform','translate('+x+' '+y+') scale('+1/scale+')')
 const layer=$('dot')
 const state=stale?'last':'live'
 if(!layer.firstElementChild||layer.dataset.state!==state){
  layer.dataset.state=state
  layer.innerHTML='<circle fill="'+color+'" fill-opacity=".14" stroke="'+color+'" stroke-opacity=".7"'+(stale?' stroke-dasharray="4 4"':'')+'/>'+
   '<path d="M0 0L-19 -32Q0 -44 19 -32Z" fill="#4599ff" fill-opacity=".54"/>'+
   '<circle id="userPoint" r="9" fill="'+color+'" stroke="white" stroke-width="2.5"/>'
 }
 layer.firstElementChild.setAttribute('r',radius)
 const cone=layer.children[1]
 cone.style.display=!stale&&Number.isFinite(angle)?'':'none'
 if(Number.isFinite(angle))cone.setAttribute('transform','rotate('+angle+')')
}
svg.addEventListener('viewchange',paintDot)
new ResizeObserver(paintDot).observe(svg)
function movePoint(targetZoom){
 cancelAnimationFrame(animation)
 let manualZoom=zoomGoal!==undefined
 const from=displayPoint||last.point
 const [x,y]=last.point
 const start=performance.now(),x0=cx,y0=cy,z0=zoom
 function step(t){
  if(!last)return
  const k=motion.matches?1:1-Math.pow(1-Math.min(1,(t-start)/380),3)
  displayPoint=[from[0]+(x-from[0])*k,from[1]+(y-from[1])*k]
  if(following){
   cx=x0+(x-x0)*k;cy=y0+(y-y0)*k
   if(zoomGoal!==undefined)manualZoom=true
   view(manualZoom?zoom:z0+(targetZoom-z0)*k)
  }else paintDot()
  if(k<1)animation=requestAnimationFrame(step)
 }
 step(start)
}
function followPosition(){
 if(active||issue)refreshPosition()
 if(!last||!following)return false
 movePoint(zoom)
 return true
}
function recenter(){
 stopZoom()
 if(!last)return
 following=true
 updateLocationButton()
 movePoint(svg.clientWidth<700?2.65:1.85)
}
function orient(event){
 const compass=event.webkitCompassHeading
 if(Number.isFinite(compass)&&event.webkitCompassAccuracy<0)return
 const north=Number.isFinite(compass)?compass:event.absolute&&Number.isFinite(event.alpha)?360-event.alpha:null
 if(north===null)return
 compassAngle=(north+(screen.orientation?.angle||0)+360)%360
 clearTimeout(compassTimer)
 compassTimer=setTimeout(()=>{compassAngle=null;paintDot()},5000)
 paintDot()
}
function listenCompass(){
 if(!window.DeviceOrientationEvent||orientationOn)return
 orientationOn=true
 window.addEventListener('deviceorientationabsolute',orient)
 window.addEventListener('deviceorientation',orient)
}
$('compass').onclick=async()=>{
 const token=requestId
 try{
  const permission=await DeviceOrientationEvent.requestPermission(true)
  if(token!==requestId)return
  if(permission==='granted'){listenCompass();$('compass').hidden=true;return}
 }catch{}
 if(token===requestId)$('compass').textContent=L('تعذّر تشغيل البوصلة','Compass unavailable')
}
function refreshPosition(){
 $('scanOrigin').hidden=!scanned
 if(scanned)$('scanOrigin').textContent=displayDigits(L('بداية مؤكدة بالمسح · ','Scan-confirmed start · ')+signName(scanned)+' · '+list[0].value)
 $('location').hidden=!directionsLocation||(!active&&!issue)
 updateLocationButton()
 $('forget').textContent=active?L('إيقاف','Stop'):L('إغلاق','Dismiss')
 $('scanNearby').textContent=L('مسح لوحة','Scan sign')
 $('nearTitle').textContent=L('بالقرب منك','Nearby')
 $('estimate').textContent=L('مسافات مستقيمة تقريبية. المعايرة غير موثّقة ولا تحدد الطابق.','Approximate straight-line distances. Alignment and floor are unverified.')
 $('around').hidden=!last||!!issue
 $('location').classList.toggle('needs-start',!list[0].value)
 $('location').classList.toggle('uncertain',!!issue&&issue!=='paused')
 $('useDoor').hidden=true
 $('useDoor').onclick=null
 $('compass').hidden=!active||orientationOn||typeof window.DeviceOrientationEvent?.requestPermission!=='function'
 $('compass').textContent=L('تفعيل البوصلة','Enable compass')
 $('signal').textContent=issue?(last?L('آخر موقع معروف','Last known position'):L('الموقع غير متاح','Location unavailable')):
  last?L('موقع تقريبي مباشر','Live estimate'):L('جارٍ تحديد موقعك…','Locating…')
 $('signal').classList.toggle('live',!!last&&!issue)
 $('nearby').replaceChildren()
 const reasons={
  unavailable:L('استخدم HTTPS واسمح بالموقع أو اختر البداية يدويًا.','Use HTTPS and allow location, or choose manually.'),
  denied:L('لم يُسمح بالموقع. اختر بداية أو امسح لوحة.','Location denied. Choose a start or scan a sign.'),
  weak:L('الإشارة ضعيفة أو خارج المخطط. امسح لوحة قريبة.','Weak signal or outside the plan. Scan a sign.'),
  stale:L('لم تصل قراءة حديثة. امسح لوحة لتأكيد البداية.','No recent fix. Scan a sign to confirm your start.'),
  paused:L('بانتظار قراءة جديدة بعد العودة.','Waiting for a fresh fix.')
 }
 $('fix').textContent=displayDigits(reasons[issue]||L('المتابعة أثناء فتح الخريطة فقط.','Tracking only while the map is visible.'))
 if(!last||issue)return
 const {accuracy,nearby}=last
 const doors=nearby.filter(p=>p.type==='door')
 const [first,second]=doors
 const suggest=accuracy<=20&&first.distance<=20&&second.distance-first.distance>2*accuracy+10
 if(!suggest&&!list[0].value){
  $('location').classList.add('uncertain')
  $('scanNearby').textContent=L('امسح لوحة لتحديد البداية','Scan sign to set start')
 }
 const accuracyText=L('دقة الجهاز نحو ','Device accuracy ≈ ')+Math.ceil(accuracy)+L(' م',' m')
 const detail=list[0].value?L('البداية ','Start ')+list[0].value:(!suggest?L('لا يمكن تأكيد المدخل.','Entrance uncertain.'):L('أقرب مدخل ','Nearest entrance ')+nameOf(first)+' · '+first.code)
 $('fix').textContent=displayDigits(accuracyText+' · '+detail)
 if(suggest&&!list[0].value){
  $('useDoor').textContent=displayDigits(L('ابدأ من ','Start at ')+first.code)
  $('useDoor').hidden=false
  $('useDoor').onclick=()=>useStart(first.code)
 }
 for(const p of [...doors.slice(0,2),nearby.find(p=>p.type==='mark'),nearby.find(p=>p.type==='stairs'),nearby.find(p=>p.type==='room')]){
  const row=document.createElement('div'),dist=document.createElement('bdi')
  row.textContent=displayDigits(nameOf(p)+' · '+p.code)
  dist.textContent=displayDigits('≈ '+Math.round(p.distance)+L(' م',' m'))
  row.append(dist);$('nearby').append(row)
 }
}
function invalidate(reason){
 liveCore?.interrupt(Date.now())
 const notify=reason!==issue&&reason!=='paused'
 issue=reason
 cancelAnimationFrame(animation)
 if(last){
  displayPoint=last.point
  if(following){[cx,cy]=displayPoint;view(zoom)}
 }
 refreshPosition();paintDot()
 if(notify&&!directionsLocation)locationMessage($('fix').textContent)
}
function beginWatch(){
 if(!isSecureContext||!navigator.geolocation?.watchPosition){
  active=false;invalidate('unavailable');return
 }
 const token=++requestId
 if(typeof window.DeviceOrientationEvent?.requestPermission!=='function')listenCompass()
 function failed(e){
  if(token!==requestId)return
  if(e.code===1){
   const routeRequest=directionsLocation
   resetFix();directionsLocation=routeRequest;invalidate('denied')
  }else invalidate('weak')
 }
 function received(fix){
  if(token!==requestId||!active)return
  const time=fix.timestamp??Date.now()
  if(last&&time<last.time)return
  const now=Date.now()
  if(!Number.isFinite(time)||time>now){invalidate('weak');return}
  const age=now-time
  if(age>=20000){invalidate('stale');return}
  if(!fix.coords||!projectFix(fix.coords)){invalidate('weak');return}
  let result
  if(liveCore){
   try{result=liveCore.observe({timestamp:time,coords:fix.coords},now,navigating)}
   catch{
    liveCore=null
    resetProgress()
    render()
    console.warn('Core unavailable. Using device position.')
   }
   if(result?.pending){
    if(last)invalidate('stale')
    return
   }
   if(result?.ignored)return
   if(result?.rejected){invalidate('weak');return}
  }
  const match=projectFix(fix.coords,result)
  if(!match){invalidate('weak');return}
  const first=!last
  if(issue)locationMessage()
  issue=''
  last={...match,time,point:result?.point??mapPosition(match.px,match.py)}
  if(result?.rerouted){resetProgress();render()}
  if(result)applyProgress?.(result)
  bearing=Number.isFinite(fix.coords.heading)&&fix.coords.speed>0?fix.coords.heading:null
  clearTimeout(expiry)
  expiry=setTimeout(()=>{if(token===requestId)invalidate('stale')},20000-age)
  refreshPosition()
  if(first&&following)recenter()
  else movePoint(zoom)
 }
 try{
  watch=navigator.geolocation.watchPosition(received,failed,{enableHighAccuracy:true,timeout:12000,maximumAge:0})
 }catch{stopSensors();active=false;invalidate('unavailable')}
}
$('around').ontoggle=()=>{if($('around').open&&matchMedia('(max-width:720px)').matches)setSheet('full')}
$('forget').onclick=()=>{resetFix();render()}
$('scanNearby').onclick=()=>$('scan').click()
function startLocation(forDirections=false){
 if(!active){
  resetFix()
  active=following=true
 }
 directionsLocation=forDirections
 refreshPosition()
 if(forDirections){
  setSheet('medium')
  $('panel').scrollTop=0
 }
 if(watch===null)beginWatch()
 else if(last)recenter()
}
$('recenter').onclick=()=>following?resetFix():recenter()
$('locate').onclick=()=>active?resetFix():startLocation()
document.addEventListener('visibilitychange',()=>{
 if(!active)return
 if(document.hidden){stopSensors();invalidate('paused');releaseTracking()}
 else if(watch===null)beginWatch()
})
window.addEventListener('pagehide',()=>{resetFix();render()})
