let ar=false,manualOpen=false
const L=(arabic,english)=>ar?arabic:english
function nameOf(p,arabic=ar){
 if(arabic)return p.name
 const names={N:'Knowledge Street',S:'South plaza',EN:'East exit · Knowledge Street',E:'East exit · College plaza',4:'East courtyard · Blue benches',W:'West entrance · step',W1:'West · north passage',W2:'West · south passage',D:'Stairs',L:'Stairs & lift',1:'Long dinosaur',2:'Spiny dinosaur',3:'Computer Science courtyard',Q1:'West lab zone',Q2:'East lab zone'}
 return fieldPlaces[p.code]?.[1]||names[p.code]||names[p.code[0]]
}
function closeSearch(){
 $('results').replaceChildren()
 $('lookupError').textContent=''
}
function normalizeSearch(value){
 return value.toLowerCase().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
  .replace(/[إأآ]/g,'ا').replace(/[ً-ْـ]/g,'').replace(/[\s.·_-]/g,'')
}
function suggestions(showSaved=false){
 closeSearch()
 const term=showSaved===true?'':normalizeSearch($('query').value)
 const matches=[]
 function add(value,title,code,aliases){
  const keys=[title,title+' '+code,...(value===code?[code]:[]),...aliases].map(normalizeSearch)
  const score=keys.includes(term)?0:keys.some(k=>k.startsWith(term))?1:keys.some(k=>k.includes(term))?2:3
  if(score<3)matches.push({value,title,code,score})
 }
 for(const n of labNumbers){
  const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(n))
  add('lab'+n,'Lab '+n,zone,[String(n),'مختبر '+n,'مختبرات','labs'])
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
 matches.sort((a,b)=>a.score-b.score)
 function result(item){
  const btn=document.createElement('button')
  btn.type='button'
  btn.textContent=item.title
  const sub=document.createElement('bdi')
  sub.textContent=item.code
  btn.append(sub)
  btn.onclick=()=>{
   rememberPlace(item.value)
   list[1].value=item.value
   list[1].onchange()
   $('query').blur()
  }
  btn.dataset.place=item.value
  return btn
 }
 if(!term){
  const scan=document.createElement('button')
  scan.type='button'
  scan.textContent=L('امسح لوحة مختبر لتحديد موقعك','Scan a lab sign to set your location')
  scan.onclick=()=>{closeSearch();$('scan').click()}
  savedSections(matches,result)
  $('results').append(scan)
 }
 const shown=term?matches:matches.filter(item=>!placeLists.favorites.includes(item.value)&&!placeLists.recent.includes(item.value))
 $('results').append(...shown.map(result))
 $('results').scrollTop=0
 if(!matches.length)$('lookupError').textContent=L('لا توجد نتائج. جرّب رقم المختبر أو اسم المعلم.','No matches. Try a lab number or landmark.')
 if(/^\d$/.test(term))return false
 return matches.length===1||(matches[0]?.score===0&&matches[1]?.score!==0)
}
function labels(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 $('privacyLabel').textContent=L('مركز الخصوصية','Privacy Center')
 const switchLabel=L('التبديل إلى الإنجليزية','Switch to Arabic')
 $('lang').title=switchLabel
 $('lang').setAttribute('aria-label',switchLabel)
 const copy={heading:L('كلية العلوم','College of Science'),tag:L('جامعة السلطان قابوس  /  مخطط تجريبي','SQU  /  Pilot floor plan'),
 ground:L('الأرضي','Ground'),locate:L('موقعي','Locate'),layerName:L('الطبقات','Layers'),landmarkText:L('أسماء المعالم','Landmark labels'),routeText:L('خط المسار','Route line'),manual:L('اختر المسار','Plan a route'),from:L('من','From'),to:L('إلى','To'),demo:L('فناء النخيل','Palm Court'),forget:L('إخفاء موقعي','Clear location'),
 legend:L('N / S / W / E مداخل · D درج · L درج ومصعد · Q منطقة مختبرات. مخطط غير رسمي، لا يُستخدم للطوارئ.','N / S / W / E entrances · D stairs · L stairs & lift · Q lab zone. Unofficial. Do not use for emergencies.')}
 for(const [id,label] of Object.entries(copy))$(id).textContent=label
 $('query').placeholder=L('مختبر، مدخل أو معلم','Lab, entrance or landmark')
 $('query').ariaLabel=$('query').placeholder
 for(const [id,label] of Object.entries({plus:L('تكبير','Zoom in'),minus:L('تصغير','Zoom out'),fit:L('احتواء','Fit map'),clear:L('إغلاق','Close'),plan:copy.heading})){
  $(id).setAttribute('aria-label',label)
  $(id).title=label
 }
 for(const select of list)for(const option of select.options){
  const p=find(option.value)
  if(!option.value)option.textContent=L('اختر نقطة','Choose a point')
  else if(p)option.textContent=nameOf(p)+' · '+p.code
  else {
   const number=labOptions.get(option.value)
   option.textContent='Lab '+number+' · '+Object.keys(labGroups).find(k=>labGroups[k].includes(number))
  }
 }
}
function draw(){
 const expanded=$('panel').classList.contains('open')
 $('sheet').textContent=expanded?L('طي','Less'):L('التفاصيل','Details')
}
function updatePanel(a,b,route,zone){
 const visible=!!(manualOpen||a||b||!$('location').hidden)
 $('panel').hidden=!visible
 document.body.classList.toggle('selected',visible)
 const point=b||a
 $('code').dir='auto'
 $('code').textContent=lab?'Lab '+lab:point?nameOf(point)+' · '+point.code:L('المسار','Route')
 $('starts').hidden=!b||!!a
 $('fromHere').textContent=L('الاتجاهات من موقعي','Directions from here')
 $('fromSign').textContent=L('مسح لوحة','Scan sign')
 draw()
 $('labNote').textContent=L('التوزيع مؤقت. ينتهي المسار عند منطقة المختبر، وموقع الباب غير مؤكد.','Lab groups are provisional. Routes end at the zone, not a verified door.')
 let message=L('اختر البداية والوجهة','Choose a start and destination')
 if(b&&!a)message=L('اختر نقطة البداية على الخريطة أو من القائمة.','Pick a start on the map or from the list.')
 if(a&&!b)message=L('اختر وجهتك من الخريطة أو ابحث عن مختبر.','Pick a destination or search for a lab.')
 if(a&&b)message=route?'':L('تعذر رسم المسار','No route available')
 $('msg').hidden=!message
 $('msg').textContent=message
}
function bindUI(){
 labels()
 $('fromHere').onclick=()=>$('locate').click()
 $('fromSign').onclick=()=>$('scan').click()
 $('lookup').onkeydown=e=>{
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  const buttons=[...$('results').children]
  if(!buttons.length)return
  e.preventDefault()
  const i=buttons.indexOf(document.activeElement)
  if(i===0&&e.key==='ArrowUp')$('query').focus()
  else buttons[i<0?0:(i+(e.key==='ArrowDown'?1:-1))%buttons.length].focus()
 }
 $('query').onfocus=()=>{$('query').select();suggestions(true)}
 $('query').oninput=()=>suggestions()
 $('lookup').onfocusout=e=>{if(e.relatedTarget&&!$('lookup').contains(e.relatedTarget))closeSearch()}
 $('lang').onclick=()=>{ar=!ar;closeSearch();labels();syncLab();render();refreshPosition();offlineLabel()}
 $('manual').onclick=()=>{menu(false);manualOpen=true;setSheet($('guide').hidden?'medium':'full');render();$('start').focus()}
 $('landmarks').onchange=e=>$('map').classList.toggle('no-landmarks',!e.target.checked)
 $('routeVisible').onchange=e=>$('map').classList.toggle('no-route',!e.target.checked)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lookup'))closeSearch()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSearch()})
}
