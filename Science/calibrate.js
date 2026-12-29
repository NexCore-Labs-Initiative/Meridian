// Field estimates are isolated from the production position and routing models.
const surveyPrivacy=(()=>{
 const key='meridian.science.survey.1'
 const controls=['N1','N3','S1','S3'], checks=['N2','S2']
 const codes=['N1','N2','N3','S1','S2','S3']
 const points=Object.fromEntries(codes.map(id=>[id,graph.points.get(id).xy]))
 const modal=$('survey'),status=$('reading')
 let records={},selected='N1',watch=null,timer,token=0,samples=[],started=0
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data?.records){records=data.records;$('surveyNotes').value=data.notes||''}
 }catch{}
 const median=values=>{
  const sorted=values.slice().sort((a,b)=>a-b),i=Math.floor(sorted.length/2)
  return (sorted[i]+sorted[sorted.length-1-i])/2
 }
 // Fit translation, uniform scale and rotation in a local east/north plane.
 // North and south midpoint readings are never included in the fit.
 function model(){
  if(!controls.every(id=>records[id]))return null
  const mean=f=>controls.reduce((sum,id)=>sum+f(id),0)/controls.length
  const lat=mean(id=>records[id].lat),lon=mean(id=>records[id].lon)
  const x=mean(id=>points[id][0]),y=mean(id=>points[id][1])
  const east=id=>(records[id].lon-lon)*111320*Math.cos(lat*Math.PI/180)
  const north=id=>(records[id].lat-lat)*111320
  const u=id=>points[id][0]-x,v=id=>y-points[id][1]
  const d=mean(i=>u(i)**2+v(i)**2)
  const a=mean(i=>u(i)*east(i)+v(i)*north(i))/d
  const b=mean(i=>u(i)*north(i)-v(i)*east(i))/d
  const errorMetres={}
  for(const i of codes.filter(i=>records[i])){
   errorMetres[i]=Math.hypot(a*u(i)-b*v(i)-east(i),b*u(i)+a*v(i)-north(i))
  }
  return {lat,lon,x,y,a,b,metresPerPixel:Math.hypot(a,b),errorMetres}
 }
 function payload(){
  return {schema:'meridian-science-ground-1',points,controls,checks,records,notes:$('surveyNotes').value,estimate:model()}
 }
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(payload()))}
  catch{status.textContent='تعذر الحفظ الدائم. صدّر الملف قبل إغلاق الصفحة.'}
 }
 function drawSurvey(){
  for(const button of $('anchors').querySelectorAll('button')){
   const id=button.id.slice(6)
   button.textContent=displayDigits(id,true)+(records[id]?' ✓':'')
   button.ariaPressed=String(selected===id)
   button.disabled=watch!==null
  }
  const count=codes.filter(id=>records[id]).length
  $('pointHint').textContent=displayDigits(selected,true)+' · '+(checks.includes(selected)?'اختبار مستقل':'نقطة معايرة')+
   (records[selected]?' · محفوظة، والحفظ مجددًا يستبدلها':'')
  $('exportSurvey').disabled=!count&&!$('surveyNotes').value
  const result=model()
  let text='المحفوظ '+count+' من 6'
  if(result){
   text+=' · مقياس أولي '+result.metresPerPixel.toFixed(3)+' م/بكسل'
   for(const id of checks)if(records[id])text+=' · فرق '+id+' نحو '+Math.round(result.errorMetres[id])+' م'
   text+=' · للمراجعة فقط'
  }
  $('quality').textContent=displayDigits(text,true)
 }
 function stop(){
  token++
  if(watch!==null)navigator.geolocation.clearWatch(watch)
  watch=null
  clearInterval(timer)
  $('measure').textContent='ابدأ القياس'
  drawSurvey()
 }
 function discard(){
  samples=[]
  $('keepFix').disabled=true
  stop()
 }
 function finish(){
  stop()
  $('keepFix').disabled=samples.length<3
  status.textContent=samples.length<3?'القراءات غير كافية. أعد المحاولة خارج المبنى.':
   displayDigits(samples.length,true)+' قراءات · وسيط الدقة المبلّغ عنها '+displayDigits(Math.round(median(samples.map(s=>s.accuracy))),true)+' م. اضغط حفظ القراءة.'
 }
 function start(){
  if(watch!==null){discard();status.textContent='أُلغي القياس.';return}
  discard()
  if(!navigator.geolocation){status.textContent='الموقع غير متاح في هذا المتصفح.';return}
  const session=token
  started=Date.now()
  function tick(){
   const left=30-Math.floor((Date.now()-started)/1000)
   if(left<=0){finish();return}
   status.textContent='اثبت مكانك · '+displayDigits(left,true)+' ث · '+displayDigits(samples.length,true)+' قراءات مقبولة'+
    (samples.length?' · آخر دقة '+displayDigits(Math.round(samples.at(-1).accuracy),true)+' م':' · ننتظر دقة ١٥ م أو أفضل')
  }
  try{
   const receive=fix=>{
    if(session!==token||fix.timestamp<started-1000||samples.some(s=>s.timestamp===fix.timestamp))return
    const {latitude:lat,longitude:lon,accuracy}=fix.coords
    if(![lat,lon,accuracy].every(Number.isFinite)||accuracy<=0||accuracy>15)return
    if(Math.abs(lat-reference.lat)>.005||Math.abs(lon-reference.lon)>.005){
     discard();status.textContent='القراءة بعيدة عن الكلية. لم تُحفظ.';return
    }
    samples.push({lat,lon,accuracy,timestamp:fix.timestamp})
    tick()
   }
   const reject=err=>{
    if(session!==token||err.code!==1)return
    discard();status.textContent='اسمح بالوصول إلى الموقع من إعدادات المتصفح ثم أعد المحاولة.'
   }
   const options={enableHighAccuracy:true,maximumAge:0,timeout:5000}
   watch=navigator.geolocation.watchPosition(receive,reject,options)
   let ticks=0
   timer=setInterval(()=>{
    tick()
    // Stationary devices may not emit additional watch events.
    if(session===token&&++ticks%5===0&&samples.length<3)
     navigator.geolocation.getCurrentPosition?.(receive,reject,options)
   },1000)
   $('measure').textContent='إلغاء القياس'
   drawSurvey();tick()
  }catch{discard();status.textContent='تعذّر تشغيل الموقع.'}
 }
 function open(){
  menu(false)
  if(active)resetFix()
  render()
  drawSurvey()
  modal.showModal()
 }
 for(const id of codes){
  if(id.endsWith('1')){
   const label=document.createElement('span')
   label.textContent=id==='N1'?'شارع المعرفة · الشمال ↑':'ساحة الكلية · الجنوب ↓'
   $('anchors').append(label)
  }
  const button=document.createElement('button')
  button.id='anchor'+id
  button.onclick=()=>{
   discard();selected=id;drawSurvey()
   status.textContent='قف عند المدخل المختار ثم ابدأ القياس لمدة ٣٠ ثانية.'
  }
  $('anchors').append(button)
 }
 $('measure').onclick=start
 $('keepFix').onclick=()=>{
  if(samples.length<3||watch!==null)return
  const mid=k=>median(samples.map(s=>s[k]))
  records[selected]={lat:mid('lat'),lon:mid('lon'),accuracy:mid('accuracy'),samples}
  discard()
  status.textContent='تم حفظ '+selected+' على الجهاز. اختر المدخل التالي.'
  persist()
 }
 $('surveyNotes').oninput=()=>{persist();drawSurvey()}
 $('exportSurvey').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}))
  link.download='Meridian-Science-'+new Date().toISOString().slice(0,10)+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
 $('eraseSurvey').onclick=()=>{
  if(!confirm('مسح جميع قياسات الكلية وملاحظاتك من هذا الجهاز؟'))return
  try{erase()}catch{status.textContent='تعذّر مسح البيانات المحفوظة.'}
 }
 function erase(){
  localStorage.removeItem(key)
  resetSurvey()
 }
 function resetSurvey(){
  records={};$('surveyNotes').value='';discard()
  status.textContent='مُسحت القياسات.'
 }
 $('surveyOpen').onclick=open
 $('surveyClose').onclick=()=>modal.close()
 modal.onclose=()=>{discard();status.textContent='اختر المدخل ثم ابدأ القياس.'}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&watch!==null){discard();status.textContent='توقف القياس عند مغادرة الصفحة. أعد المحاولة.'}
 })
 if(new URLSearchParams(location.search).get('survey')==='1')open()
 window.addEventListener('storage',event=>{
  if((event.key===key||event.key===null)&&event.newValue===null)resetSurvey()
 })
 return {erase,count:()=>Object.keys(records).length,notes:()=>!!$('surveyNotes').value}
})()
