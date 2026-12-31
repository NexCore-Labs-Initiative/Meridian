;(()=>{

 const dialog=$('scanner'),video=$('feed'),still=$('still'),feedback=$('feedback')
 let candidate,epoch=0,poll,fallback
 function labels(){
   for(const [key,value] of Object.entries({
     scanText:L('مسح لوحة','Scan sign'),scanTitle:L('حدّد موقعك','Find your position'),
     scanHelp:L('وجّه الكاميرا إلى رمز اللوحة، مثل LAB ١٧. القارئ تجريبي وقد لا يتعرّف على بعض الخطوط. تُقرأ الصورة على جهازك فقط.','Centre one room code in the frame. Processing stays on your device.'),
     camera:L('فتح الكاميرا','Open camera'),upload:L('اختيار صورة','Choose photo'),
     capture:L('اقرأ الرمز','Read sign'),tryLabel:L('بدون كاميرا؟ جرّب قراءة لوحة افتراضية.','No camera? Test a sample sign.'),
     trySign:L('جرّب','Try sign'),signs:L('عرض لوحات المبنى على جهاز آخر','Display signs on another device')
   }))$(key).textContent=value
   $('scan').setAttribute('aria-label',$('scanText').textContent)
   $('exitScan').setAttribute('aria-label',L('إغلاق','Close'))
   $('example').dir=ar?'rtl':'ltr'
   for(const option of $('example').options)option.textContent=signName(option.value)
   $('example').setAttribute('aria-label',L('لوحة تجريبية','Sample sign'))
 }
 for(const code of SignReader.codes)$('example').add(new Option(code,code))
 function stop(){
   feedback.classList.remove('loading')
   clearTimeout(poll)
   clearTimeout(fallback)
   $('camera').hidden=false
   video.srcObject?.getTracks().forEach(track=>track.stop())
   video.srcObject=null
   video.hidden=$('capture').hidden=true
 }
 function scanError(message){
   feedback.textContent=''
   notify('scanNotice',message,true)
 }
 function clear(){
   notify('scanNotice','')
   stop()
   candidate=null
   $('accept').hidden=still.hidden=true
   still.getContext('2d').clearRect(0,0,560,160)
   feedback.textContent=''
   return ++epoch
 }
 const retry=()=>L('تعذّرت القراءة. قرّب لوحة واحدة كاملة وثابتة من الكاميرا.','No reliable match. Fill the frame with one complete, steady sign.')
 function frame(source){
   const w=source.videoWidth||source.width,h=source.videoHeight||source.height
   if(!w||!h)return false
   const k=Math.max(560/w,160/h)
   still.getContext('2d').drawImage(source,(560-w*k)/2,(160-h*k)/2,w*k,h*k)
   return true
 }
 async function analyse(source){
   if(!frame(source)){scanError(retry());return}
   const reading=SignReader.scan(source,still).catch(()=>null)
   stop()
   still.hidden=false
   const token=++epoch
   feedback.textContent=L('جارٍ القراءة…','Reading…')
   const result=await reading
   if(token!==epoch)return
   if(!result){scanError(retry());return}
   confirmSign(result)
 }
 function confirmSign(result){
   stop()
   still.hidden=false
   if(!SignReader.codes.includes(result)){
     candidate=null
     $('accept').hidden=true
     feedback.textContent=result+(result.includes('/')?L(' · قرّب لوحة واحدة',' · Centre one sign'):L(' · موقع الباب غير مؤكد',' · Door location unverified'))
     return
   }
   candidate=result
   const zone=labZone(Number(result.slice(4)))
   feedback.textContent=signName(result)+' · '+displayDigits(zone)+L(' · هل أنت في هذه المنطقة بالطابق الأرضي؟ توزيع المختبرات مؤقت.',' · Are you in this ground-floor zone? Lab locations are provisional.')
   $('accept').textContent=L('اعتماد المنطقة كبداية','Use zone as start')
   $('accept').hidden=false
 }
 function autoScan(token){
   let previous=null,lastTime=-1
   feedback.textContent=L('جارٍ المسح تلقائيًا…','Scanning automatically…')
   fallback=setTimeout(()=>{
     if(token!==epoch)return
     $('capture').hidden=false
     feedback.textContent=L('المسح مستمر. ثبّت الهاتف أو اقرأ الرمز يدويًا.','Still scanning. Hold steady or read manually.')
   },5000)
   async function sample(){
     if(token!==epoch||!dialog.open)return
     if(video.readyState>=2&&video.currentTime!==lastTime&&frame(video)){
       lastTime=video.currentTime
       const result=await SignReader.scan(video,still).catch(()=>null)
       if(token!==epoch||!dialog.open)return
       if(result&&previous===result){
         confirmSign(result)
         return
       }
       previous=result
     }
     poll=setTimeout(sample,400)
   }
   sample()
 }
 $('scan').onclick=()=>{
   clear();labels();dialog.dir=ar?'rtl':'ltr'
   $('example').value='LAB 17'
   dialog.showModal()
   openCamera()
 }
 $('exitScan').onclick=()=>dialog.close()
 dialog.onclose=clear
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&dialog.open){clear();$('photo').value=''}
 })
 $('camera').onclick=openCamera
 async function openCamera(){
   const token=clear()
   $('camera').hidden=true
   feedback.classList.add('loading')
   feedback.textContent=L('بانتظار الكاميرا…','Waiting for camera…')
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
     if(token!==epoch||!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
     video.srcObject=stream;video.hidden=false
     await video.play()
     if(token!==epoch)return
     feedback.classList.remove('loading')
     autoScan(token)
   }catch{
     if(token!==epoch)return
     stop()
     scanError(L('الكاميرا غير متاحة. تحقّق من إذن الكاميرا واتصال HTTPS أو اختر صورة.','Camera unavailable. Check HTTPS and camera permission, or choose a photo.'))
   }
 }
 $('capture').onclick=()=>analyse(video)
 $('upload').onclick=()=>{clear();$('photo').click()}
 $('photo').onchange=async e=>{
   const file=e.target.files[0]
   e.target.value=''
   if(!file)return
   const token=clear()
   let image
   try{
     image=await createImageBitmap(file)
     if(token===epoch)await analyse(image)
   }catch{if(token===epoch)scanError(retry())}
   finally{image?.close()}
 }
 $('trySign').onclick=async()=>{
   const token=clear()
   const image=await SignReader.plate($('example').value)
   if(token===epoch)await analyse(image)
 }
 $('accept').onclick=()=>{
   if(!candidate)return
   useStart(labZone(Number(candidate.slice(4))),candidate);dialog.close()
 }

 document.addEventListener('meridian:language',labels)
 labels()
})()
