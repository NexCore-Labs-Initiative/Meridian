;(()=>{
 const dialog=$('scanner'),video=$('feed'),still=$('still'),feedback=$('feedback')
 let candidate,epoch=0
 function labels(){
   for(const [key,value] of Object.entries({
     scanText:L('مسح لوحة','Scan sign'),scanTitle:L('حدّد موقعك','Find your position'),
     scanHelp:L('ضع رمز قاعة واحدة وسط الإطار. تُقرأ الصورة على جهازك فقط.','Centre one room code in the frame. Processing stays on your device.'),
     camera:L('فتح الكاميرا','Open camera'),upload:L('اختيار صورة','Choose photo'),
     capture:L('اقرأ الرمز','Read sign'),tryLabel:L('بدون كاميرا؟ جرّب قراءة لوحة افتراضية.','No camera? Test a sample sign.'),
     trySign:L('جرّب','Try sign'),signs:L('عرض لوحات المبنى على جهاز آخر','Display signs on another device')
   }))$(key).textContent=value
   $('scan').title=$('scanText').textContent
   $('scan').setAttribute('aria-label',$('scan').title)
   $('exitScan').setAttribute('aria-label',L('إغلاق','Close'))
   $('example').setAttribute('aria-label',L('لوحة تجريبية','Sample sign'))
 }
 for(const code of SignReader.codes)$('example').add(new Option(code,code))
 function stop(){
   video.srcObject?.getTracks().forEach(track=>track.stop())
   video.srcObject=null
   video.hidden=$('capture').hidden=true
 }
 function clear(){
   stop()
   candidate=null
   $('accept').hidden=still.hidden=true
   still.getContext('2d').clearRect(0,0,560,160)
   feedback.textContent=''
   return ++epoch
 }
 const retry=()=>L('تعذّرت القراءة. قرّب لوحة واحدة كاملة وثابتة من الكاميرا.','No reliable match. Fill the frame with one complete, steady sign.')
 async function analyse(source){
   const w=source.videoWidth||source.width,h=source.videoHeight||source.height
   if(!w||!h){feedback.textContent=retry();return}
   const k=Math.max(560/w,160/h)
   still.getContext('2d').drawImage(source,(560-w*k)/2,(160-h*k)/2,w*k,h*k)
   stop()
   still.hidden=false
   const token=++epoch
   feedback.textContent=L('جارٍ القراءة…','Reading…')
   const result=await SignReader.read(still).catch(()=>null)
   if(token!==epoch)return
   if(!result){feedback.textContent=retry();return}
   candidate=result
   const upper=building.points.get(result).floor===1
   const floor=upper?L('الطابق الأول','First floor'):L('الطابق الأرضي','Ground floor')
   feedback.textContent=L('هل أنت عند باب ','Are you at ')+result+' · '+floor+L('؟ وجهتك ','? Destination ')+room(n)
   $('accept').textContent=L('تأكيد موقعي وحساب المسار','Confirm and route')
   $('accept').hidden=false
 }
 $('scan').onclick=()=>{
   clear();labels();dialog.dir=ar?'rtl':'ltr'
   $('example').value=room(n)==='A-101'?'A-204':'A-101'
   dialog.showModal()
 }
 $('exitScan').onclick=()=>dialog.close()
 dialog.onclose=clear
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&dialog.open){clear();$('photo').value=''}
 })
 $('camera').onclick=async()=>{
   const token=clear()
   feedback.textContent=L('بانتظار الكاميرا…','Waiting for camera…')
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
     if(token!==epoch||!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
     video.srcObject=stream;video.hidden=false
     await video.play()
     if(token!==epoch)return
     feedback.textContent='';$('capture').hidden=false
   }catch{
     if(token!==epoch)return
     stop()
     feedback.textContent=L('الكاميرا غير متاحة. تحقّق من إذن الكاميرا واتصال HTTPS أو اختر صورة.','Camera unavailable. Check HTTPS and camera permission, or choose a photo.')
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
   }catch{if(token===epoch)feedback.textContent=retry()}
   finally{image?.close()}
 }
 $('trySign').onclick=async()=>{
   const token=clear()
   const image=await SignReader.plate($('example').value)
   if(token===epoch)await analyse(image)
 }
 $('accept').onclick=()=>{
   if(!candidate)return
   locator.cancel()
   trip=Navigation.create(candidate,room(n))
   f=building.points.get(candidate).floor
   notice='';on=true
   $('panel').classList.remove('open')
   $('panel').scrollTop=0
   viewport.fit();draw();dialog.close()
 }
 $('lang').addEventListener('click',labels)
 labels()
})()
