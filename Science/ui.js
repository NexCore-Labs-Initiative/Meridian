let ar=false,manualOpen=false
const L=(arabic,english)=>ar?arabic:english
function nameOf(p){
 if(ar)return p.name
 const names={N:'Knowledge Street',S:'South plaza',E:'East entrance',W:'West entrance · step',W1:'West · upper passage',W2:'West · lower passage',D:'Stairs',L:'Stairs & lift',1:'Long dinosaur',2:'Spiny dinosaur',3:'Computer Science courtyard',Q1:'West lab zone',Q2:'East lab zone'}
 return names[p.code]||names[p.code[0]]
}
function closeSearch(){
 $('results').replaceChildren()
 $('lookupError').textContent=''
}
function suggestions(){
 closeSearch()
 const term=$('query').value.toLowerCase().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/مختبر|lab|[ -]/g,'')
 for(const n of labNumbers.filter(v=>String(v).includes(term))){
  const btn=document.createElement('button')
  btn.type='button'
  btn.textContent='Lab '+n
  const sub=document.createElement('small')
  sub.textContent=Object.keys(labGroups).find(k=>labGroups[k].includes(n))
  btn.append(sub)
  btn.onclick=()=>selectLab(n)
  $('results').append(btn)
 }
}
function labels(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 const switchLabel=L('التبديل إلى الإنجليزية','Switch to Arabic')
 $('lang').title=switchLabel
 $('lang').setAttribute('aria-label',switchLabel)
 const copy={heading:L('كلية العلوم','College of Science'),tag:L('جامعة السلطان قابوس  /  مخطط تجريبي','SQU  /  Pilot floor plan'),
 ground:L('الأرضي','Ground'),locate:L('موقعي','Locate'),layerName:L('الطبقات','Layers'),landmarkText:L('أسماء المعالم','Landmark labels'),routeText:L('خط المسار','Route line'),manual:L('اختر المسار','Plan a route'),from:L('من','From'),to:L('إلى','To'),demo:L('فناء النخيل','Palm Court'),forget:L('إخفاء موقعي','Clear location'),
 legend:L('N / S / W / E مداخل · D درج · L درج ومصعد · Q منطقة مختبرات. مخطط غير رسمي، لا يُستخدم للطوارئ.','N / S / W / E entrances · D stairs · L stairs & lift · Q lab zone. Unofficial. Do not use for emergencies.')}
 for(const [id,label] of Object.entries(copy))$(id).textContent=label
 $('query').placeholder=L('ابحث عن مختبر','Search labs')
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
 $('code').textContent=lab?'Lab '+lab:b?.code||a?.code||L('المسار','Route')
 draw()
 $('labNote').textContent=L('التوزيع مؤقت. ينتهي المسار عند منطقة المختبر، وموقع الباب غير مؤكد.','Lab groups are provisional. Routes end at the zone, not a verified door.')
 let message=L('اختر البداية والوجهة','Choose a start and destination')
 if(b&&!a)message=L('اختر مدخلًا أو امسح لوحة لتحديد البداية.','Choose an entrance or scan a sign to start.')
 if(a&&!b)message=L('اختر وجهتك من الخريطة أو ابحث عن مختبر.','Pick a destination or search for a lab.')
 if(a&&b){
  const target=lab?L('منطقة ','Zone ')+zone:nameOf(b)
  message=!route?L('تعذر رسم المسار','No route available'):a===b?L('أنت في المنطقة نفسها','Same zone'):[a.code,...directions(route.nodes),target].join(ar?' ← ':' → ')
  if(route?.links.includes(stepEdge))message+=L(' · درجة عند الوصلة الغربية',' · Step at west passage')
  if(lab)message+=L(' · موقع الباب غير مؤكد',' · Door unverified')
 }
 $('msg').textContent=message
}
function bindUI(){
 labels()
 $('query').onfocus=$('query').oninput=suggestions
 $('lang').onclick=()=>{ar=!ar;closeSearch();labels();render();refreshPosition()}
 $('manual').onclick=()=>{menu(false);manualOpen=true;setSheet('medium');render();$('start').focus()}
 $('landmarks').onchange=e=>$('map').classList.toggle('no-landmarks',!e.target.checked)
 $('routeVisible').onchange=e=>$('map').classList.toggle('no-route',!e.target.checked)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lookup'))closeSearch()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSearch()})
}
