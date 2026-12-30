;(()=>{
 const selector='.pin,.unit,.tools button,#scan,#clearSearch,#lang,#layers,#savePlace,#sharePlace,#swapPoints,#pointClose,#pointClear,#clear,#end,#exitScan,#privacyClose,#surveyClose'
 const tip=document.createElement('div')
 tip.id='mapTooltip'
 // The controls already expose their names to assistive technology.
 tip.setAttribute('aria-hidden','true')
 let current,timer
 function hide(){
  clearTimeout(timer)
  current=null
  tip.remove()
 }
 function show(el){
  if(!el||el===current||el.disabled)return
  hide()
  current=el
  timer=setTimeout(()=>{
   if(!el.getClientRects().length)return hide()
   const arabic=document.documentElement.lang==='ar'
   let label=el.getAttribute('aria-label')||el.textContent.trim()
   if(el.matches('.unit')){
    const code=el.dataset.room
    const kind=Number(code)%7===6?(arabic?'مختبر':'Laboratory'):(arabic?'قاعة':'Classroom')
    if(!label.startsWith(kind))label=kind+' · '+label
   }
   if(el.id==='lang')label=arabic?'التبديل إلى الإنجليزية':'Switch to Arabic'
   if(el.id==='surveyClose')label=arabic?'إغلاق':'Close'
   if(!label)return hide()
   tip.textContent=label
   ;(el.closest('dialog')||document.body).append(tip)
   const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
   const x=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))
   const y=r.top>=h+18?r.top-h-10:r.bottom+10
   tip.style.left=x+'px'
   tip.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px'
  },380)
 }
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='touch'&&!e.buttons)show(e.target.closest(selector))
 })
 document.addEventListener('pointerout',e=>{
  if(current&&current.contains(e.target)&&!current.contains(e.relatedTarget))hide()
 })
 document.addEventListener('focusin',e=>{
  if(e.target.matches(':focus-visible'))show(e.target.closest(selector))
 })
 document.addEventListener('focusout',hide)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},true)
 for(const event of ['pointerdown','pointercancel','click','scroll','wheel'])
  document.addEventListener(event,hide,{capture:true,passive:true})
 window.addEventListener('blur',hide)
 window.addEventListener('resize',hide)
 new MutationObserver(()=>{
  if(current&&!current.isConnected)hide()
 }).observe(document.getElementById('map'),{childList:true,subtree:true})
})()
