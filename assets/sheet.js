const panel=$('panel'),grip=$('grip')
const sizes=['mini','medium','full']
function setSheet(size){
 panel.dataset.size=size
 panel.classList.toggle('open',size==='full')
 panel.scrollTop=0
 $('sheet').ariaExpanded=String(size==='full')
}
$('sheet').onclick=()=>{
 setSheet(panel.classList.contains('open')?'medium':'full')
 draw()
}
let drag
grip.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('#end,#clear')||!matchMedia('(max-width:720px)').matches)return
 e.target.setPointerCapture(e.pointerId)
 drag={y:e.clientY,height:panel.offsetHeight,id:e.pointerId}
}
grip.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const dy=drag.y-e.clientY
 if(!drag.active&&Math.abs(dy)<7)return
 drag.active=true
 grip.setPointerCapture(e.pointerId)
 panel.style.height=Math.max(88,drag.height+dy)+'px'
}
grip.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 if(drag.active){
   const dy=drag.y-e.clientY
   const step=Math.abs(dy)>32?Math.sign(dy):0
   setSheet(sizes[Math.max(0,Math.min(2,sizes.indexOf(panel.dataset.size)+step))])
   panel.style.height=''
   draw()
 }
 drag=null
}
grip.onpointercancel=()=>{drag=null;panel.style.height=''}
function menu(open){
 $('menu').hidden=!open
 $('layers').ariaExpanded=String(open)
}
$('layers').onclick=()=>menu($('menu').hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#layers,#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
setSheet('medium')
