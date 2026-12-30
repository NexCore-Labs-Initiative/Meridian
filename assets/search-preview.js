/* Preview only. Never invoke the selection or routing handlers. */
function bindMapPreview(resolve,restore=()=>{},results=document.getElementById('results')){
 let active,target,translatedMap
 function clear(){
  if(!active)return
  if(target){
   target.classList.remove('search-preview')
   translatedMap?.style.removeProperty('translate')
  }
  active=target=translatedMap=null
  restore()
 }
 function show(button){
  if(active===button)return
  clear()
  active=button
  target=resolve(button.dataset.place)
  if(!target)return
  target.classList.add('search-preview')
  // Reveal a covered or offscreen location without changing the saved pan or zoom.
  const rect=target.querySelector('rect').getBoundingClientRect()
  const menu=results.getBoundingClientRect()
  const map=document.getElementById('map').getBoundingClientRect()
  let left=Math.max(0,map.left),right=Math.min(innerWidth,map.right)
  let top=Math.max(0,map.top),bottom=Math.min(innerHeight,map.bottom)
  if(results.closest('dialog')&&innerWidth<721)return
  if(menu.width>innerWidth*.6)top=Math.max(top,menu.bottom)
  else if(menu.left<innerWidth/2)left=Math.max(left,menu.right)
  else right=Math.min(right,menu.left)
  function offset(start,end,low,high){
   if(end-start+32>high-low)return (low+high-start-end)/2
   return Math.max(low+16-start,Math.min(0,high-16-end))
  }
  const dx=offset(rect.left,rect.right,left,right)
  const dy=offset(rect.top,rect.bottom,top,bottom)
  if(dx||dy){
   translatedMap=target.ownerSVGElement
   translatedMap.style.translate=dx+'px '+dy+'px'
  }
 }
 results.addEventListener('pointerover',event=>{
  if(event.pointerType==='touch')return
  const button=event.target.closest('button[data-place]')
  if(button)show(button)
 })
 results.addEventListener('pointerout',event=>{
  if(active&&!active.contains(event.relatedTarget))clear()
 })
 results.addEventListener('pointercancel',clear)
 window.addEventListener('blur',clear)
 new MutationObserver(()=>{if(active&&!results.contains(active))clear()})
  .observe(results,{childList:true,subtree:true})
 return clear
}

// Localize display strings only. Route keys and sign IDs remain unchanged.
function displayDigits(value,arabic=document.documentElement.lang==='ar'){
 return arabic?String(value).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]):String(value).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632)
}
const searchInput=document.querySelector('header input[type=search]')
searchInput.addEventListener('input',()=>{
 const text=displayDigits(searchInput.value)
 if(text===searchInput.value)return
 const {selectionStart,selectionEnd}=searchInput
 searchInput.value=text
 searchInput.setSelectionRange(selectionStart,selectionEnd)
})

function searchGroup(label,expanded){
 const group=document.createElement('div')
 group.className='searchGroup'
 const head=document.createElement('h3')
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='groupToggle'
 toggle.textContent=label
 const body=document.createElement('div')
 body.className='groupBody'
 const items=document.createElement('div')
 body.append(items)
 function setOpen(open){
  toggle.setAttribute('aria-expanded',String(open))
  body.inert=!open
  group.classList.toggle('expanded',open)
 }
 toggle.onclick=()=>{
  if(body.inert){
   const previous=group.parentElement.querySelector('.searchGroup.expanded')
   if(previous){
    previous.classList.remove('expanded')
    previous.querySelector('.groupToggle').setAttribute('aria-expanded','false')
    previous.querySelector('.groupBody').inert=true
   }
  }
  setOpen(body.inert)
 }
 setOpen(expanded)
 head.append(toggle)
 group.append(head,body)
 return {group,head,items}
}

function appendSearchGroups(items,category,makeButton,expanded,container=document.getElementById('results')){
 const groups=new Map()
 for(const item of items){
  const label=category(item)
  if(!groups.has(label))groups.set(label,searchGroup(label,expanded&&groups.size===0))
  groups.get(label).items.append(makeButton(item))
 }
 for(const {group} of groups.values())container.append(group)
}
