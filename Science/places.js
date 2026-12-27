// Store catalog IDs only. Device fixes and route origins never enter storage or links.
const placeLists={favorites:[],recent:[]}
const placePrefix='meridian.science.'
let rememberSearches=true
try{rememberSearches=localStorage.getItem(placePrefix+'remember')!=='off'}catch{}
let sessionOnly=false
function validPlace(id){
 return typeof id==='string'&&(labOptions.has(id)||!!find(id))
}
function saveList(key,ids){
 placeLists[key]=ids
 try{localStorage.setItem(placePrefix+key,JSON.stringify(ids))}
 catch{sessionOnly=true}
}
function rememberPlace(id){
 if(!rememberSearches)return
 saveList('recent',[id,...placeLists.recent.filter(v=>v!==id)].slice(0,6))
}
function savedSections(matches,result){
 for(const key of ['favorites','recent']){
  if(!placeLists[key].length)continue
  const section=document.createElement('section')
  section.className='placeSection'
  section.dataset.list=key
  const head=document.createElement('div')
  head.textContent=key==='favorites'?L('المفضلة','Favorites'):L('آخر عمليات البحث','Recent searches')
  if(key==='recent'){
   const clear=document.createElement('button')
   clear.id='clearRecent'
   clear.type='button'
   clear.textContent=L('مسح السجل','Clear history')
   clear.onclick=()=>{saveList('recent',[]);$('query').focus();suggestions(true)}
   head.append(clear)
  }
  section.append(head)
  for(const id of placeLists[key]){
   const item=matches.find(m=>m.value===id)
   if(item)section.append(result(item))
  }
  $('results').append(section)
 }
}
function updatePlaceActions(){
 const id=list[1].value
 $('placeActions').hidden=!id
 $('placeNotice').textContent=''
 $('placeLink').hidden=true
 const saved=placeLists.favorites.includes(id)
 $('savePlace').ariaPressed=String(saved)
 $('savePlace').ariaLabel=$('savePlace').title=saved?L('إزالة من المفضلة','Remove from favorites'):L('إضافة إلى المفضلة','Add to favorites')
 $('sharePlace').ariaLabel=$('sharePlace').title=L('مشاركة الوجهة','Share destination')
 $('placeLink').ariaLabel=L('رابط الوجهة','Destination link')
}
async function shareDestination(){
 const id=list[1].value
 if(!validPlace(id))return
 const url='https://nexcore-labs-initiative.github.io/Meridian/?place='+encodeURIComponent(id)
 const title='Meridian · '+$('code').textContent
 $('placeNotice').textContent=''
 $('placeLink').hidden=true
 if(navigator.share){
  try{await navigator.share({title,url});return}
  catch(error){if(error.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url)
  if(list[1].value===id)$('placeNotice').textContent=L('تم نسخ رابط الوجهة','Destination link copied')
 }catch{
  if(list[1].value!==id)return
  $('placeNotice').textContent=L('انسخ رابط الوجهة','Copy the destination link')
  $('placeLink').value=url
  $('placeLink').hidden=false
  $('placeLink').select()
 }
}
function initPlaces(){
 for(const key of Object.keys(placeLists)){
  try{
   const ids=JSON.parse(localStorage.getItem(placePrefix+key))
   if(Array.isArray(ids))placeLists[key]=[...new Set(ids.filter(validPlace))]
  }catch{/* In-memory lists still work when storage is unavailable. */}
 }
 $('placeActions').onpointerdown=e=>e.stopPropagation()
 $('savePlace').onclick=()=>{
  const id=list[1].value
  if(!validPlace(id))return
  const ids=placeLists.favorites
  saveList('favorites',ids.includes(id)?ids.filter(v=>v!==id):[id,...ids])
  updatePlaceActions()
  $('placeNotice').textContent=sessionOnly?L('التغيير لهذه الجلسة فقط','Change applies to this session only'):
   placeLists.favorites.includes(id)?L('أُضيفت إلى المفضلة','Saved to favorites'):L('أُزيلت من المفضلة','Removed from favorites')
 }
 $('sharePlace').onclick=shareDestination
 const id=new URLSearchParams(location.search).get('place')
 if(validPlace(id)){
  list[1].value=id
  list[1].onchange()
 }else if(id)$('lookupError').textContent=L('الوجهة غير متاحة','Destination unavailable')
 updatePlaceActions()
}
