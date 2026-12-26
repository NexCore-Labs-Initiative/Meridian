// Approximate north-up registration from the reference view centre, crop and scale bar.
// Replace with field-checked anchors before using distances for directions.
const reference={lat:23.5918845,lon:58.1678281,x:537,y:307,metresPerPixel:20/66}
const labZone=n=>Object.keys(labGroups).find(zone=>labGroups[zone].includes(n))
let requestId=0
function resetFix(){
 requestId++
 $('locate').disabled=false
 $('dot').replaceChildren()
 $('nearby').replaceChildren()
 $('useDoor').hidden=$('forget').hidden=true
 $('useDoor').onclick=null
 $('fix').textContent='معايرة تجريبية للمداخل الخارجية فقط · لا يحدد الموقع الطابق'
}
function useStart(code){
 if(floor)floors[0].click()
 list[0].value=code
 list[0].onchange()
}
function projectFix({latitude,longitude,accuracy}){
 const {lat,lon,x,y,metresPerPixel:s}=reference
 if(![latitude,longitude,accuracy].every(Number.isFinite)||accuracy<=0||accuracy>35)return null
 const px=x+(longitude-lon)*111320*Math.cos(lat*Math.PI/180)/s
 const py=y-(latitude-lat)*111320/s
 if(px<0||px>1045||py<0||py>529)return null
 const nearby=pins.map(p=>{
  const [u,v]=graph.points.get(p.node).xy
  return {...p,distance:Math.hypot(px-u,py-v)*s}
 }).sort((a,b)=>a.distance-b.distance)
 return {px,py,r:accuracy/s,nearby,accuracy}
}
function showFix(coords){
 const match=projectFix(coords)
 if(!match){
  $('fix').textContent='القراءة خارج نطاق الرسم أو دقتها منخفضة. اختر مدخلًا أو امسح لوحة مختبر.'
  return
 }
 const {px,py,r,nearby,accuracy}=match
 mode=0;view(1);render()
 $('dot').innerHTML='<g transform="translate('+px+' '+py+')"><circle r="'+r+'" fill="#429dff30" stroke="#68afff"/><circle r="7" fill="#227bd8" stroke="white" stroke-width="2"/></g>'
 $('forget').hidden=false
 const doors=nearby.filter(p=>p.type==='door')
 const [first,second]=doors
 const suggest=accuracy<=20&&first.distance<=40&&second.distance-first.distance>2*accuracy+10
 $('fix').textContent='قراءة واحدة · دقة الجهاز نحو '+Math.ceil(accuracy)+' م. المسافات مستقيمة تقريبية ولا تشمل خطأ المعايرة. '+(suggest?'تأكد من المدخل قبل اعتماده.':'لا يمكن ترجيح مدخل بثقة. اختر يدويًا أو امسح لوحة.')
 if(suggest){
  $('useDoor').textContent='ابدأ من '+first.code
  $('useDoor').hidden=false
  $('useDoor').onclick=()=>useStart(first.code)
 }
 for(const p of [...doors.slice(0,2),nearby.find(p=>p.type==='mark'),nearby.find(p=>p.type==='stairs'),nearby.find(p=>p.type==='room')]){
  const label=document.createElement('small')
  label.textContent=p.name+' · '+p.code+' ≈ '+Math.round(p.distance)+' م'
  $('nearby').append(label)
 }
}
$('forget').onclick=resetFix
$('locate').onclick=()=>{
 if(floor)floors[0].click()
 resetFix()
 const token=requestId
 if(!isSecureContext||!navigator.geolocation){
  $('fix').textContent='الموقع غير متاح. افتح عبر HTTPS أو localhost أو اختر البداية يدويًا.'
  return
 }
 $('locate').disabled=true
 $('forget').hidden=false
 $('fix').textContent='جارٍ تحديد موقعك لمرة واحدة…'
 function finish(fix){
  if(token!==requestId)return
  $('locate').disabled=false
  if(fix)showFix(fix.coords)
  else $('fix').textContent='تعذّر تحديد الموقع. تحقّق من الإذن أو اختر البداية يدويًا.'
 }
 try{navigator.geolocation.getCurrentPosition(finish,()=>finish(null),{enableHighAccuracy:true,timeout:10000,maximumAge:0})}
 catch{finish(null)}
}
window.addEventListener('pagehide',resetFix)
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetFix()})
$('orig').addEventListener('click',resetFix)
