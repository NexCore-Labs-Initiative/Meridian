// A newer action replaces the previous notice, including its dismissal timer.
let currentNotice,noticeTimer,noticeAnimation
function notify(id,message,error=false){
 if(!message&&currentNotice?.id!==id)return
 clearTimeout(noticeTimer)
 noticeAnimation?.cancel()
 if(currentNotice)currentNotice.textContent=''
 currentNotice=null
 if(!message)return
 const el=currentNotice=$(id)
 el.classList.toggle('error',error)
 el.textContent=message
 const duration=error?4200:2400
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const visible={opacity:1,transform:'translateY(0)'}
  noticeAnimation=el.animate([
   {opacity:0,transform:'translateY(-5px)'},{...visible,offset:170/duration},
   {...visible,offset:1-170/duration},{opacity:0,transform:'translateY(-3px)'}
  ],{duration,fill:'forwards'})
 }
 noticeTimer=setTimeout(()=>notify(id,''),duration)
}
document.addEventListener('meridian:language',()=>{if(currentNotice)notify(currentNotice.id,'')})
let ar=false,manualOpen=false
const L=(arabic,english)=>ar?arabic:english
const labName=number=>L('مختبر ','Lab ')+displayDigits(number)
const signName=code=>ar?labName(code.slice(4)):code
function nameOf(p,arabic=ar){
 if(arabic)return displayDigits(p.name)
 const names={N:'Knowledge Street',S:'South plaza',EN:'East exit · Knowledge Street',E:'East exit · College plaza',4:'East courtyard · Blue benches',W:'West entrance · step',W1:'West · north passage',W2:'West · south passage',D:'Stairs',L:'Stairs & lift',1:'Long dinosaur',2:'Spiny dinosaur',3:'Computer Science courtyard',Q1:'West lab zone',Q2:'East lab zone'}
 return fieldPlaces[p.code]?.[1]||names[p.code]||names[p.code[0]]
}
function previewPoint(value){
 const selector=value.startsWith('lab')?'[data-lab="'+value.slice(3)+'"]':'[data-code="'+value+'"]'
 return $('drawing').querySelector(selector)
}
const clearPreview=bindMapPreview(previewPoint)
function closeSearch(refresh=false){
 clearPreview()
 clearResults(refresh)
 $('lookupError').textContent=''
}
function normalizeSearch(value){
 return value.toLowerCase().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
  .replace(/[إأآ]/g,'ا').replace(/[ً-ْـ]/g,'').replace(/[\s.·_-]/g,'')
}
const searchGroups={
 labs:['المختبرات','Labs'],
 entrances:['المداخل','Entrances'],
 departments:['الأقسام والإدارة','Departments & administration'],
 stairs:['السلالم والمصاعد','Stairs & lifts'],
 mark:['الساحات والمعالم','Courtyards & landmarks'],
 exits:['الممرات والمخارج','Passages & exits'],
 facilities:['المرافق','Facilities']
}
function searchCategory(value){
 if(labOptions.has(value)||['GEO','PHY','Q1','Q2'].includes(value))return 'labs'
 if(['MAT','CS','STAT','ADM'].includes(value))return 'departments'
 if(['W1','W2','E','EN'].includes(value))return 'exits'
 const type=find(value)?.type
 if(type==='door')return 'entrances'
 return type in searchGroups?type:'facilities'
}
function matchingPlaces(term){
 const matches=[]
 function add(value,title,code,aliases){
  const keys=[title,title+' '+code,...(value===code?[code]:[]),...aliases].map(normalizeSearch)
  const score=keys.includes(term)?0:keys.some(k=>k.startsWith(term))?1:keys.some(k=>k.includes(term))?2:3
  const category=searchCategory(value)
  const groupMatch=term&&searchGroups[category].some(label=>normalizeSearch(label).includes(term))
  if(score<3||groupMatch)matches.push({value,title,code,score,category})
 }
 for(const n of labNumbers){
  const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(n))
  add('lab'+n,labName(n),zone,[String(n),'Lab '+n,'مختبر '+n,'مختبرات','labs'])
 }
 for(const p of pins){
  const aliases=[p.name,nameOf(p,false)]
  if(p.type==='door')aliases.push('مدخل '+p.code,'entrance '+p.code,'بوابة','مداخل',p.code.startsWith('N')?'شمالي north':p.code.startsWith('S')?'جنوبي south':'')
  if(p.type==='stairs')aliases.push('سلالم','stairs '+p.code,'درج '+p.code)
  if(p.code.startsWith('L'))aliases.push('elevator','lift '+p.code,'مصعد '+p.code,'مصاعد')
  if(p.code.startsWith('N'))aliases.push('مدخل شمالي','المدخل الشمالي','north entrance')
  if(p.type==='door'&&p.code.startsWith('S'))aliases.push('مدخل جنوبي','المدخل الجنوبي','south entrance')
  if(p.code==='3')aliases.push('computer science','كمبيوتر ساينس')
  if(p.code==='CS')aliases.push('قسم الحاسب','قسم الكمبيوتر','Computer Science department')
  if(p.code==='PHY')aliases.push('physics labs')
  if(p.code==='GEO')aliases.push('earth science labs')
  if(p.type==='mark')aliases.push('معالم','landmarks')
  add(p.code,nameOf(p),p.code,aliases.filter(Boolean))
 }
 const order=Object.keys(searchGroups)
 matches.sort((a,b)=>a.score-b.score||order.indexOf(a.category)-order.indexOf(b.category))
 return matches
}
function placeButton(item,choosePoint){
 const btn=document.createElement('button')
 btn.type='button'
 btn.textContent=item.title
 const sub=document.createElement('bdi')
 sub.textContent=displayDigits(item.code)
 btn.append(sub)
 btn.onclick=()=>choosePoint(item.value)
 btn.dataset.place=item.value
 return btn
}
function suggestions(showSaved=false){
 closeSearch(true)
 const term=showSaved===true?'':normalizeSearch($('query').value)
 const matches=matchingPlaces(term)
 const result=item=>placeButton(item,value=>{
  rememberPlace(value)
  list[1].value=value
  list[1].onchange()
  $('query').blur()
 })
 if(!term){
  const scan=document.createElement('button')
  scan.type='button'
  scan.textContent=L('امسح لوحة مختبر لتحديد موقعك','Scan a lab sign to set your location')
  scan.onclick=()=>{closeSearch();$('scan').click()}
  savedSections(matches,result)
  $('results').append(scan)
 }
 const shown=term?matches:matches.filter(item=>!placeLists.favorites.includes(item.value)&&!placeLists.recent.includes(item.value))
 appendSearchGroups(shown,item=>L(...searchGroups[item.category]),result,!!term)
 $('results').scrollTop=0
 if(!matches.length)notify('lookupError',L('لا توجد نتائج. جرّب رقم المختبر أو اسم المعلم.','No matches. Try a lab number or landmark.'),true)
 if(/^\d$/.test(term))return false
 return matches.length===1||(matches[0]?.score===0&&matches[1]?.score!==0)
}
function labels(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 document.title=L('ميريديان — كلية العلوم','Meridian — College of Science')
 $('surveyOpen').textContent=L('المعايرة','Calibration')
 Array.from($('labs').children).forEach((button,i)=>button.textContent=labName(labNumbers[i]))
 $('privacyLabel').textContent=L('مركز الخصوصية','Privacy Center')
 const switchLabel=L('التبديل إلى الإنجليزية','Switch to Arabic')
 $('lang').setAttribute('aria-label',switchLabel)
 const copy={heading:L('كلية العلوم','College of Science'),tag:L('جامعة السلطان قابوس  /  مخطط تجريبي','SQU  /  Pilot floor plan'),
 ground:L('الطابق الأرضي','Ground'),locate:L('موقعي','Locate'),layerName:L('الطبقات','Layers'),landmarkText:L('أسماء المعالم','Landmark labels'),routeText:L('خط المسار','Route line'),manual:L('اختر المسار','Plan a route'),from:L('من','From'),to:L('إلى','To'),forget:L('إخفاء موقعي','Clear location'),
 legend:L('N / S / W / E مداخل · D درج · L درج ومصعد · Q منطقة مختبرات. مخطط غير رسمي، لا يُستخدم للطوارئ.','N / S / W / E entrances · D stairs · L stairs & lift · Q lab zone. Unofficial. Do not use for emergencies.')}
 for(const [id,label] of Object.entries(copy))$(id).textContent=label
 $('query').placeholder=L('ابحث…','Search…')
 $('query').ariaLabel=L('مختبر، مدخل أو معلم','Lab, entrance or landmark')
 $('clearSearch').ariaLabel=L('مسح البحث','Clear search')
 for(const [id,label] of Object.entries({plus:L('تكبير','Zoom in'),minus:L('تصغير','Zoom out'),fit:L('احتواء','Fit map'),clear:L('إغلاق','Close'),plan:copy.heading})){
  $(id).setAttribute('aria-label',label)
 }
 for(const select of list)for(const option of select.options){
  const p=find(option.value)
  if(!option.value)option.textContent=L('اختر نقطة','Choose a point')
  else if(p)option.textContent=nameOf(p)+' · '+displayDigits(p.code)
  else {
   const number=labOptions.get(option.value)
   option.textContent=labName(number)+' · '+displayDigits(Object.keys(labGroups).find(k=>labGroups[k].includes(number)))
  }
 }
}
function draw(){
 const expanded=$('panel').classList.contains('open')
 $('sheet').textContent=expanded?L('طي','Less'):L('التفاصيل','Details')
}
function updatePanel(a,b,route,zone){
 const visible=!!(manualOpen||a||b)
 $('panel').hidden=!visible
 document.body.classList.toggle('selected',visible)
 const point=b||a
 for(const select of list){
  const field=$(select.id+'Field')
  field.textContent=select.selectedOptions[0]?.textContent||''
  field.ariaLabel=$(select===list[0]?'from':'to').textContent+' · '+field.textContent
 }
 $('swapPoints').hidden=!(a&&b)
 $('swapPoints').ariaLabel=L('تبديل البداية والوجهة','Swap start and destination')
 $('code').dir='auto'
 $('code').textContent=lab?labName(lab):!b&&labOptions.has(list[0].value)?labName(labOptions.get(list[0].value)):point?nameOf(point)+' · '+displayDigits(point.code):L('المسار','Route')
 $('starts').hidden=!b||!!a
 $('fromHere').textContent=L('المسار من موقعي','Directions from here')
 $('fromSign').textContent=L('مسح لوحة','Scan sign')
 draw()
 $('labNote').textContent=L('توزيع المختبرات مؤقت. ينتهي المسار عند منطقة المختبر لأن موقع الباب غير مؤكّد.','Lab groups are provisional. Routes end at the zone, not a verified door.')
 let message=L('اختر نقطة البداية والوجهة','Choose a start and destination')
 if(b&&!a)message=L('اختر نقطة البداية من الخريطة أو من القائمة.','Pick a start on the map or from the list.')
 if(a&&!b)message=L('اختر وجهتك من الخريطة أو ابحث عن مختبر.','Pick a destination or search for a lab.')
 if(a&&b)message=route?'':L('تعذر رسم المسار','No route available')
 $('msg').hidden=!message
 $('msg').textContent=message
}
function bindUI(){
 bindPointPicker()
 labels()
 $('fromHere').onclick=()=>startLocation(true)
 $('fromSign').onclick=()=>$('scan').click()
 $('lookup').onkeydown=e=>{
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  const visible=[...$('results').querySelectorAll('button:not(#clearRecent)')].filter(btn=>!btn.closest('[inert]'))
  const options=visible.filter(btn=>btn.dataset.place)
  const buttons=$('query').value && options.length ? options : visible
  if(!buttons.length)return
  e.preventDefault()
  const i=buttons.indexOf(document.activeElement)
  if(i===0&&e.key==='ArrowUp')$('query').focus()
  else buttons[i<0?0:(i+(e.key==='ArrowDown'?1:-1))%buttons.length].focus()
 }
 $('query').onfocus=()=>{$('query').select();suggestions(true)}
 $('query').oninput=()=>suggestions()
 $('lookup').onfocusout=e=>{if(e.relatedTarget&&!$('lookup').contains(e.relatedTarget))closeSearch()}
 $('lang').onclick=()=>switchLanguage(()=>{ar=!ar;closeSearch();labels();syncLab();render();refreshPosition();offlineLabel()})
 $('manual').onclick=()=>{menu(false);manualOpen=true;setSheet($('guide').hidden?'medium':'full');render();$('start').focus()}
 $('landmarks').onchange=e=>$('map').classList.toggle('no-landmarks',!e.target.checked)
 $('routeVisible').onchange=e=>$('map').classList.toggle('no-route',!e.target.checked)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lookup'))closeSearch()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('results').childElementCount){
  e.preventDefault()
  closeSearch()
 }})
}

function bindPointPicker(){
 const dialog=$('pointPicker'),input=$('pointQuery'),results=$('pointResults')
 const clearPointPreview=bindMapPreview(previewPoint,undefined,results)
 let target
 function search(){
  clearPointPreview()
  results.replaceChildren()
  const term=normalizeSearch(input.value)
  const matches=matchingPlaces(term)
  appendSearchGroups(matches,item=>L(...searchGroups[item.category]),item=>placeButton(item,value=>{
   clearPointPreview()
   dialog.close()
   if(value===target.value)return
   target.value=value
   if(list.every(field=>field.value))setSheet('medium')
   target.onchange()
  }),!!term,results)
  if(!matches.length)results.textContent=L('لا توجد نتائج. جرّب اسمًا أو رقمًا آخر.','No matches. Try another name or number.')
  results.scrollTop=0
 }
 for(const select of list)$(select.id+'Field').onclick=()=>{
  target=select
  const title=select===list[0]?L('نقطة البداية','Starting point'):L('الوجهة','Destination')
  $('pointTitle').textContent=input.ariaLabel=title
  $('pointClose').ariaLabel=L('إغلاق','Close')
  $('pointClear').ariaLabel=L('مسح البحث','Clear search')
  input.placeholder=$('query').placeholder
  input.value=''
  search()
  dialog.showModal()
  input.focus()
 }
 input.oninput=()=>{
  const pos=input.selectionStart
  input.value=displayDigits(input.value)
  input.setSelectionRange(pos,pos)
  search()
 }
 $('pointClear').onclick=()=>{input.value='';search();input.focus()}
 $('pointClose').onclick=()=>dialog.close()
 dialog.onclose=clearPointPreview
 dialog.onkeydown=e=>{
  if(e.target===input&&e.key==='Enter'){
   e.preventDefault()
   const first=results.querySelector('[data-place]')
   if(first&&!first.closest('[inert]'))first.click()
  }
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  const buttons=[input,...results.querySelectorAll('button')].filter(b=>!b.closest('[inert]'))
  const i=buttons.indexOf(e.target)
  if(i<0)return
  e.preventDefault()
  buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
 $('swapPoints').onclick=()=>{
  const [from,to]=list
  if(!from.value||!to.value)return
  const old=from.value
  from.value=to.value
  to.value=old
  setSheet('medium')
  from.onchange()
 }
}
