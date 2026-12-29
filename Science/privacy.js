;(()=>{
 const dialog=$('privacy'),status=$('privacyStatus')
 const names=()=>({
  recent:L('سجل البحث','Search history'),
  favorites:L('المفضلة','Favorites'),
  survey:L('القياسات والملاحظات','Survey and notes')
 })
 const failed=()=>L('تعذّر تغيير التخزين الدائم. راجع إعدادات بيانات الموقع.','Could not change saved data. Check browser storage settings.')
 function drawLists(){
  $('privacyLists').replaceChildren()
  for(const [key,title] of Object.entries(names())){
   const survey=key==='survey'
   const count=survey?surveyPrivacy.count():placeLists[key].length
   const notes=survey&&surveyPrivacy.notes()
   const row=document.createElement('div'),label=document.createElement('span'),clear=document.createElement('button')
   row.className='privacyRow'
   label.textContent=title+' · '+displayDigits(count)+(notes?L(' + ملاحظات',' + notes'):'')
   clear.id='erase-'+key
   clear.textContent=L('مسح','Clear')
   clear.ariaLabel=clear.textContent+' '+title
   clear.disabled=!count&&!notes
   clear.onclick=()=>{
    const warning=survey?L(' سيُحذف سجل القياسات والملاحظات. احتفظ بنسخة قبل المسح إن كنت تحتاجها.',' Export any readings you need first.'):''
    if(!confirm(L('مسح ','Clear ')+title+L(' من هذا المتصفح؟',' from this browser?')+warning))return
    try{
     if(survey)surveyPrivacy.erase()
     else{
      localStorage.removeItem(placePrefix+key)
      placeLists[key]=[]
      closeSearch()
      updatePlaceActions()
     }
     drawLists()
     status.textContent=L('تم مسح ','Cleared ')+title
    }catch{status.textContent=failed()}
   }
   row.append(label,clear)
   $('privacyLists').append(row)
  }
 }
 function showUse(){
  $('stopGeo').hidden=!active&&!last
  $('geoInfo').textContent=(active?L('المتابعة مفعّلة. ','Tracking enabled. '):L('المتابعة متوقفة. ','Tracking off. '))+
   L('لتقدير موقعك واتجاهك على الخريطة. الإيقاف يزيل المؤشر ويبقي المسار.','Location and compass help place and orient the marker. Stopping removes it and keeps your route.')
 }
 let generation=0
 async function check(name,id){
  const token=generation
  const states={granted:L('مسموح','Allowed'),denied:L('محظور','Blocked'),prompt:L('عند الطلب','Ask first')}
  const field=$(id)
  field.textContent=L('راجع المتصفح','Check browser')
  try{
   const permission=await navigator.permissions.query({name})
   if(token!==generation||!dialog.open)return
   const update=()=>{field.textContent=states[permission.state]||L('غير معروف','Unknown')}
   update()
   permission.addEventListener('change',update)
   dialog.addEventListener('close',()=>permission.removeEventListener('change',update),{once:true})
  }catch{/* Permission queries are optional. Never request access to learn the state. */}
 }
 function open(){
  menu(false)
  closeSearch()
  generation++
  status.textContent=''
  $('privacyPolicy').open=false
  $('rememberSearch').checked=rememberSearches
  $('privacyClose').ariaLabel=L('إغلاق','Close')
  const copy={
   privacyTitle:$('privacyLabel').textContent,
   privacyIntro:L('اختر البداية والوجهة يدويًا دون إذن الموقع أو الكاميرا.','Pick both endpoints manually without location or camera permission.'),
   permissionTitle:L('أذونات المتصفح','Browser permissions'),
   geoName:L('الموقع','Location'),camName:L('الكاميرا','Camera'),
   stopGeo:L('إيقاف المتابعة','Stop tracking'),
   camInfo:L('لقراءة لوحة تختار مسحها. تُعالج الصورة على الجهاز وتتوقف الكاميرا عند إغلاق الماسح.','Scan a sign on your device. Closing the scanner stops the camera.'),
   localTitle:L('في هذا المتصفح','In this browser'),
   historyLabel:L('حفظ عمليات البحث الجديدة','Save future searches'),
   policyTitle:L('الخصوصية واستخدام البيانات','Privacy and data use')
  }
  for(const [id,text] of Object.entries(copy))$(id).textContent=text
  $('policyBody').replaceChildren()
  for(const text of [
   L('لتغيير الأذونات أو سحبها، افتح إعدادات الموقع في المتصفح أو إعدادات التطبيق في جهازك. إيقاف المتابعة لا يسحب الإذن.','Change or revoke permissions in your browser’s site settings or device app settings. Stopping tracking leaves permissions unchanged.'),
   L('لا يسجل التطبيق مسار تحركك. يمكنك تأكيد المدخل المقترح. يحفظ سجل البحث آخر ست وجهات اخترتها. تعطيله لا يمسح السجل السابق.','The app keeps no movement log. You confirm any suggested entrance. History keeps six recent selections. Turning it off preserves existing entries.'),
   L('تحفظ أداة المعايرة الإحداثيات والدقة والتوقيت عند حفظ القراءة، والملاحظات أثناء الكتابة. مسحها هنا لا يحذف الملفات المصدّرة أو نسخ الأجهزة الأخرى.','The survey stores coordinates, accuracy and timestamps when you save a reading, and notes as you type. Clearing it leaves exported files and other devices untouched.'),
   L('رابط المشاركة يتضمن رمز الوجهة فقط. يستقبل GitHub Pages طلبات الصفحة والرابط عند الاتصال. ملفات الخريطة المحفوظة للعمل دون إنترنت منفصلة عن هذه البيانات.','Shared links include only the destination ID. GitHub Pages receives online page requests including the URL. Offline map files are separate from these records.')
  ]){
   const p=document.createElement('p')
   p.textContent=text
   $('policyBody').append(p)
  }
  showUse()
  drawLists()
  $('layers').focus({preventScroll:true})
  dialog.showModal()
  dialog.scrollTop=0
  check('geolocation','geoState')
  check('camera','camState')
 }
 $('privacyOpen').onclick=open
 $('privacyClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{generation++}
 $('stopGeo').onclick=()=>{
  resetFix()
  render()
  showUse()
  status.textContent=L('توقفت المتابعة.','Tracking stopped.')
 }
 $('rememberSearch').onchange=e=>{
  rememberSearches=e.target.checked
  try{
   localStorage.setItem(placePrefix+'remember',rememberSearches?'on':'off')
   status.textContent=rememberSearches?L('سيتم حفظ الاختيارات الجديدة.','New selections will be saved.'):L('توقف حفظ الاختيارات الجديدة. السجل السابق باقٍ.','New selections will not be saved. Existing history is unchanged.')
  }catch{status.textContent=failed()}
 }
 window.addEventListener('storage',e=>{
  if(e.key===null||e.key===placePrefix+'remember')rememberSearches=e.newValue!=='off'
  for(const key of Object.keys(placeLists)){
   if(e.key!==null&&e.key!==placePrefix+key)continue
   try{
    const ids=JSON.parse(e.newValue)
    placeLists[key]=Array.isArray(ids)?ids.filter(validPlace):[]
    closeSearch()
    updatePlaceActions()
   }catch{}
  }
  if(dialog.open){
   $('rememberSearch').checked=rememberSearches
   drawLists()
  }
 })
})()
