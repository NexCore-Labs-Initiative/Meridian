// Deferred after the map and sheet. Direct file previews need no service worker.
let offlineReady=false,offlineFailed=false
let installEvent=null,updatePending=false
const standaloneMode=matchMedia('(display-mode: standalone)')
let installed=standaloneMode.matches||navigator.standalone===true
function installLabel(){
 const button=$('installApp')
 button.hidden=installed||!isSecureContext||location.protocol==='file:'
 button.textContent=installEvent?L('تثبيت Meridian','Install Meridian'):L('طريقة التثبيت','How to install')
 if(button.hidden||installEvent)$('installHelp').hidden=true
 button.ariaExpanded=String(!$('installHelp').hidden)
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 $('installHelp').textContent=apple?
  L('افتح الموقع في Safari، ثم مشاركة، ثم إضافة إلى الشاشة الرئيسية. اختر فتح كتطبيق ويب إذا ظهر.','In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if offered.'):
  L('من قائمة المتصفح اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية، إذا توفر الخيار.','In the browser menu choose Install app or Add to Home screen, if available.')
 $('updateState').hidden=!updatePending
 $('updateState').textContent=updatePending?L('تحديث جاهز. احفظ قياساتك وأغلق كل نوافذ Meridian ثم افتحه مجددًا.','Update ready. Save readings, close all Meridian windows and tabs, then reopen.'):''
}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 installEvent=event
 installLabel()
})
window.addEventListener('appinstalled',()=>{
 installed=true
 installEvent=null
 installLabel()
})
$('installApp').onclick=async()=>{
 if(!installEvent){
  $('installHelp').hidden=!$('installHelp').hidden
  installLabel()
  return
 }
 const request=installEvent
 installEvent=null
 try{await request.prompt()}catch{$('installHelp').hidden=false}
 installLabel()
}
function offlineLabel(){
 installLabel()
 const status=$('offlineState')
 $('demo').hidden=!navigator.onLine
 status.hidden=location.protocol==='file:'
 status.textContent=offlineReady?
  (navigator.onLine?L('الخريطة جاهزة بدون إنترنت','Map ready offline'):L('بدون إنترنت · خريطة محفوظة','Offline · Saved map')):
  offlineFailed?L('تعذّر حفظ الخريطة على هذا الجهاز','Offline map unavailable'):
  L('جارٍ حفظ الخريطة…','Saving map…')
}
async function prepareMap(){
 if(location.protocol==='file:')return
 try{
  if(!('serviceWorker' in navigator))throw Error('No service worker')
  const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  function checkUpdate(){
   updatePending=!!registration.waiting&&!!registration.active
   installLabel()
  }
  function observe(){
   const worker=registration.installing
   if(worker)worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!registration.active){offlineFailed=true;offlineLabel()}
    checkUpdate()
   })
   checkUpdate()
  }
  registration.addEventListener('updatefound',observe)
  observe()
  await navigator.serviceWorker.ready
  offlineReady=true
 }catch{
  offlineReady=!!('serviceWorker' in navigator&&navigator.serviceWorker.controller)
  offlineFailed=!offlineReady
 }
 offlineLabel()
}
initPlaces()
offlineLabel()
window.addEventListener('online',()=>{offlineLabel();if(offlineFailed)prepareMap()})
window.addEventListener('offline',offlineLabel)
window.addEventListener('load',prepareMap,{once:true})
