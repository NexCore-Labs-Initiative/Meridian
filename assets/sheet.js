const panel=$('panel'),grip=$('grip')
const sizes=['mini','medium','full']
let resizing,restoreSize
// Feedback belongs to actual navigation changes, never a redraw or reload.
function navigationPulse(arrived=false){
 if(document.hidden||!navigator.maxTouchPoints||typeof navigator.vibrate!=='function')return
 try{navigator.vibrate(arrived?[18,55,18]:12)}catch{} // Device policy may block vibration.
}
function setSheet(size){
 const animate=!panel.hidden&&matchMedia('(max-width:720px) and (prefers-reduced-motion:no-preference)').matches
 const from=animate?panel.getBoundingClientRect().height:0
 resizing?.cancel()
 panel.style.height=''
 if(size==='mini'&&panel.dataset.size!=='mini')restoreSize=panel.dataset.size
 panel.dataset.size=size
 panel.classList.toggle('open',size==='full')
 panel.scrollTop=0
 $('sheet').ariaExpanded=String(size==='full')
 if(animate){
  const to=panel.getBoundingClientRect().height
  if(from!==to)resizing=panel.animate([{height:from+'px'},{height:to+'px'}],{duration:210,easing:'cubic-bezier(.2,.7,.3,1)'})
 }
}
function toggleSheet(){
 if(panel.dataset.size==='mini')setSheet(restoreSize||'medium')
 else setSheet(panel.classList.contains('open')?'medium':'full')
 draw()
}
// A touch release after a swipe may not generate a compatibility click.
// Handle it once, leaving keyboard and assistive activation intact.
let drag,handledTouch=false
$('sheet').onclick=e=>{
 if(handledTouch&&e.detail>0)return
 toggleSheet()
}
grip.onpointerdown=e=>{
 if(e.isPrimary)handledTouch=false
 if(!e.isPrimary||e.button!==0||e.target.closest('#end,#clear')||!matchMedia('(max-width:720px)').matches)return
 e.target.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,height:panel.offsetHeight,id:e.pointerId}
}
grip.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const dy=drag.y-e.clientY
 if(!drag.active&&Math.abs(dy)<7)return
 resizing?.cancel()
 drag.active=true
 grip.setPointerCapture(e.pointerId)
 panel.style.height=Math.max(88,drag.height+dy)+'px'
}
grip.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 if(drag.active){
   const dy=drag.y-e.clientY
   const step=Math.abs(dy)>32?Math.sign(dy):0
   const minSize=panel.classList.contains('location-only')?1:0
   setSheet(sizes[Math.max(minSize,Math.min(2,sizes.indexOf(panel.dataset.size)+step))])
   panel.style.height=''
   draw()
 }else if(e.pointerType==='touch'&&e.target.closest('#sheet')){
   handledTouch=true
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)toggleSheet()
 }
 drag=null
}
// The sheet moves on pointerup. Prevent a synthetic tap on the field now underneath.
grip.addEventListener('touchend',e=>{
 if(handledTouch&&e.cancelable)e.preventDefault()
},{passive:false})
grip.onpointercancel=()=>{drag=null;panel.style.height=''}
function menu(open){
 $('menu').hidden=!open
 $('layers').ariaExpanded=String(open)
}
$('layers').onclick=()=>menu($('menu').hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#layers,#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
setSheet('medium')

// Keep the final results visible only during dismissal. Typing replaces them synchronously.
let dismissResults
function clearResults(refresh=false){
 const list=$('results')
 if(refresh){
  dismissResults?.cancel()
  dismissResults=null
  list.inert=false
  list.replaceChildren()
  return
 }
 if(!list.childElementCount||dismissResults)return
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return list.replaceChildren()
 dismissResults=list.animate([{opacity:getComputedStyle(list).opacity},{opacity:0,translate:'0 -4px'}],
  {duration:115,fill:"forwards",easing:'ease-in'})
 list.inert=true
 dismissResults.onfinish=event=>{if(event.target===dismissResults)clearResults(true)}
}

// Finish a pending dismissal before another action can select a new destination.
const closePanelButton=$('clear')||$('end')
const resetPanel=closePanelButton.onclick
let closingPanel
function finishPanelClose(){
 if(!closingPanel)return
 closingPanel.cancel()
 closingPanel=null
 panel.inert=false
 resetPanel()
}
const endPrompt=document.createElement('dialog')
endPrompt.id='endPrompt'
endPrompt.setAttribute('aria-labelledby','endQuestion')
endPrompt.innerHTML='<strong id="endQuestion"></strong><div class="row"><button type="button" autofocus id="continueTrip"></button><button type="button" id="confirmEnd"></button></div>'
document.body.append(endPrompt)
$('continueTrip').onclick=()=>endPrompt.close()
$('confirmEnd').onclick=()=>{
 endPrompt.close()
 closePanel()
}
closePanelButton.onclick=()=>{
 const inProgress=$('guide')?navigating&&!$('guide').classList.contains('arrived'):trip&&!state.arrived
 if(!inProgress)return closePanel()
 $('endQuestion').textContent=L('هل تريد إنهاء الرحلة؟','End this trip?')
 $('continueTrip').textContent=L('متابعة الملاحة','Continue trip')
 $('confirmEnd').textContent=L('إنهاء الرحلة','End trip')
 endPrompt.showModal()
}
function closePanel(){
 if(closingPanel)return
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return resetPanel()
 closingPanel=panel.animate([{opacity:getComputedStyle(panel).opacity},{opacity:0,translate:'0 8px'}],
  {duration:145,fill:"forwards",easing:'cubic-bezier(.4,0,.8,.5)'})
 panel.inert=true
 closingPanel.onfinish=finishPanelClose
}
document.addEventListener('pointerdown',finishPanelClose,true)
document.addEventListener('keydown',finishPanelClose,true)

function switchLanguage(renderLanguage){
 function update(){
  renderLanguage()
  document.dispatchEvent(new Event('meridian:language'))
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return update()
 if(document.startViewTransition){
  document.startViewTransition(update)
 }else{
  update()
  document.body.animate([{opacity:.72},{opacity:1}],{duration:170,easing:'ease-out'})
 }
}

// Only dismiss the top surface. A pan, pinch or selection is not a background tap.
let outsideTap
function outsideDialog(dialog,e){
 const r=dialog.getBoundingClientRect()
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
}
document.addEventListener('pointerdown',e=>{
 outsideTap=null
 if(!e.isPrimary||e.button!==0)return
 const dialog=e.target.closest('dialog[open]')
 if(dialog){
  if(e.target!==dialog||!outsideDialog(dialog,e))return
 }else{
  if(panel.hidden||!$('menu').hidden||$('results').childElementCount)return
  if(e.target.closest('#map,#panel,header,button,a,input,select,.tools,.pin,.unit,[role=button]'))return
 }
 outsideTap={x:e.clientX,y:e.clientY,dialog}
},true)
document.addEventListener('pointermove',e=>{
 if(outsideTap&&Math.hypot(e.clientX-outsideTap.x,e.clientY-outsideTap.y)>5)outsideTap=null
},true)
document.addEventListener('pointercancel',()=>{outsideTap=null},true)
document.addEventListener('click',e=>{
 const tap=outsideTap
 outsideTap=null
 if(!tap||!e.detail||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)return
 if(tap.dialog){
  if(e.target===tap.dialog&&outsideDialog(tap.dialog,e))tap.dialog.close()
 }else dismissOutside()
},true)
$('map').addEventListener('meridian:backgroundtap',dismissOutside)
function dismissOutside(){
 if(!panel.hidden&&$('menu').hidden&&!$('results').childElementCount&&!document.querySelector('dialog[open]')){
  // Science shows the guide, Palm Court shows the trip summary.
  const route=$('guide')||$('summary')
  if(route&&!route.hidden){
   if(panel.dataset.size==='mini')return
   setSheet('mini')
   $('sheet').textContent=L('التفاصيل','Details')
  }else closePanelButton.click()
 }
}

$('clearSearch').onclick=()=>{
 const input=$('query')||$('q')
 input.value=''
 input.focus({preventScroll:true})
 // Focusing opens suggestions. Dismiss them without changing the selected route.
 clearResults(true)
 if($('lookupError'))$('lookupError').textContent=''
}

// Keep a single reload checkpoint in this tab. Never persist sensor readings.
;(()=>{
 const key='meridian:trip:1:'+location.pathname
 window.addEventListener('pagehide',()=>{
  try{
   sessionStorage.removeItem(key)
   if(closingPanel)return
   const progress=tripCheckpoint()
   if(progress)sessionStorage.setItem(key,JSON.stringify({progress,ar,size:panel.dataset.size}))
  }catch{} // Navigation still works with storage disabled.
 },true)
 window.addEventListener('DOMContentLoaded',()=>{
  let saved
  try{
   const raw=sessionStorage.getItem(key)
   sessionStorage.removeItem(key)
   if(!raw||performance.getEntriesByType('navigation')[0]?.type!=='reload')return
   saved=JSON.parse(raw)
  }catch{return}
  if(!saved?.progress||!sizes.includes(saved.size)||typeof saved.ar!=='boolean')return
  if(!resumeTrip(saved.progress,saved.ar))return
  setSheet(saved.size)
  draw()
  document.dispatchEvent(new Event('meridian:language'))
 },{once:true})
})()
