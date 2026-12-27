// Deferred after the map and sheet. Direct file previews need no service worker.
let offlineReady=false,offlineFailed=false
function offlineLabel(){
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
  if(!registration.active&&registration.installing){
   const worker=registration.installing
   worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!registration.active){offlineFailed=true;offlineLabel()}
   })
  }
  await navigator.serviceWorker.ready
  offlineReady=true
 }catch{offlineFailed=true}
 offlineLabel()
}
initPlaces()
offlineLabel()
window.addEventListener('online',offlineLabel)
window.addEventListener('offline',offlineLabel)
window.addEventListener('load',prepareMap,{once:true})
