const $=k=>document.getElementById(k),S=$('start'),A=$('lift'),L=(a,b)=>ar?a:b
let ar=false,f=0,n=null,origin=null,on=true
const tones=['#c5d4d8','#8eacb4','#5b8490','#355e6c','#1c3d48']
const boxes=[[270,70,110,100],[380,70,200,100],[580,70,110,100],[750,170,130,300],[560,470,320,100],[80,470,320,100],[80,170,130,120]]
const locator=locationControl(building.arrivalZones)
let routeTo
const room=k=>k===null?"":id(k%7,+(k>=7)),dist=k=>routeTo?.(room(k))?.metres ?? NaN
// Keep sign IDs intact for routing and scanning, localize only the displayed name.
const roomLabel=code=>ar?displayDigits(code.replace(/^LAB-/, 'مختبر ')):code
function splitPath(route){
 const paths=[[],[]]
 for(const key of route?.nodes||[]){
   const point=building.points.get(key)
   paths[point.floor].push(point.xy)
 }
 return paths
}

const R=(a,b,w,h,c='#1c1f24',stroke='#eceae438')=>'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+stroke+'"/>'
const T=(a,b,t,c='#9a9b96',cl='')=>'<text class="'+cl+'" x="'+a+'" y="'+b+'" text-anchor="middle" fill="'+c+'">'+displayDigits(t)+'</text>'
const C=(a,b,r,c='none',stroke='#eceae438')=>'<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'"/>'
const P=(d,c='#eceae438',w=1)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
function palm(a,b){let g=C(a,b,20);for(let j=0;j<12;j++)g+='<path transform="translate('+a+' '+b+') rotate('+j*30+')" d="M0 0 Q-8 -9 0 -23 Q6 -9 0 0" fill="#eceae40c" stroke="#eceae448"/>';return '<g class="map-palm">'+g+'</g>'}
function setup(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 $('layerName').textContent=L('الطبقات','Layers')
 $('heatLabel').textContent=L('مسافات المشي','Walking distances')
 $('end').ariaLabel=L('إنهاء والعودة للخريطة','End and explore')
 $('scanHere').textContent=L('مسح لوحة قاعة','Scan a room sign')
 let v=S.value;S.innerHTML=[L('المواقف','Parking'),L('بوابة الجنوب','South gate'),L('المدخل الغربي','West entrance')].map((t,j)=>'<option value="'+j+'">'+t+'</option>').join('');S.prepend(new Option(L('اختر نقطة البداية','Choose a starting point'),''))
 S.options[0].disabled=true
 S.value=v
 for(let [k,t] of Object.entries({lang:L('English','العربية'),ground:L('الأرضي','Ground'),first:L('الأول','First'),heading:L('مبنى فناء النخيل','Palm Court'),tag:L('مبنى مريديان الأكاديمي','MAB 02  /  Floor plan'),key:L('مسافة المشي الأفقية (م)','Horizontal distance (m)'),from:L('الانطلاق من','Start from'),step:L('مسار بلا درج','Step-free route'),distance:L('المسافة الأفقية','Horizontal distance'),pathLabel:L('المسار','Route'),note:L('مبنى افتراضي للتجربة فقط.','Fictional building · Design study'),prior:L('المخطط السابق','Compare MAB 01')}))$(k).textContent=t
 document.title=L('ميريديان — فناء النخيل','Meridian — Palm Court')
 $('code').dir='auto'
 $('q').value=displayDigits($('q').value)
 $('q').placeholder=L('ابحث…','Search…')
 $('q').ariaLabel=L('ابحث عن قاعة','Search rooms')
 $('clearSearch').ariaLabel=L('مسح البحث','Clear search')
 for(let [k,t] of Object.entries({in:L('تكبير','Zoom in'),out:L('تصغير','Zoom out'),fit:L('احتواء','Fit map')})){$(k).setAttribute('aria-label',t)}
 document.querySelectorAll('.scale span').forEach((span,i)=>span.textContent=displayDigits(i*30)+(i===5?'+':''))
 $('ramp').innerHTML=tones.map(c=>'<i style="background:'+c+'"></i>').join('')
 draw()
}
function draw(){
 locator.render()
 $('closure').textContent=L('محاكاة تعطّل المصعد','Simulate lift closure')
 const opts={stepFree:A.checked,closed:new Set($('closed').checked?['lift']:[])}
 state=origin && n!==null ? (trip||Navigation.create(origin,room(n))).update(opts)
   : {here:origin,path:null,routeTo:origin?routesFrom(building,origin,opts):null}
 const ready=n!==null&&!!origin
 $('panel').hidden=n===null
 document.body.classList.toggle('selected',n!==null)
 $('panel').classList.toggle('pending',!origin)
 $('summary').hidden=$('controls').hidden=!ready
 $('toggle').disabled=!state.path
 $('toggle').textContent=on?L('إخفاء المسار','Hide route'):L('إظهار المسار','Show route')
 document.querySelector('.key').hidden=!origin||!$('heat').checked
 routeTo=state.routeTo
 const route=state.path
 const u=+(n>=7),i=n%7,names=[L('الشمال','North arcade'),L('رواق الفسيفساء','Mosaic arcade'),L('رواق البوابة','Gate arcade'),L('رواق النخيل','Palm arcade')],loc=[0,0,0,1,2,2,3]
 $('tabs').classList.toggle('first',!!f);['ground','first'].forEach((k,j)=>$(k).setAttribute('aria-pressed',j===f))
 $('panel').classList.toggle('walking',!!trip)
 $('sel').textContent=i===6?L('مختبر','Laboratory'):L('قاعة دراسية','Classroom')
 $('code').textContent=roomLabel(room(n));$('where').textContent=$(['ground','first'][u]).textContent+' · '+names[loc[i]]
 let m=dist(n),el=$('meters'),old=parseFloat(el.value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632))
 cancelAnimationFrame(el.frame)
 if(!route)el.value="—";else if(!isFinite(old)||matchMedia('(prefers-reduced-motion: reduce)').matches)el.value=displayDigits(m.toFixed(1))+L(' م',' m')
 else {let start=performance.now();function tick(t){let k=Math.min(1,Math.max(0,(t-start)/400));el.value=displayDigits((old+(m-old)*(1-(1-k)**3)).toFixed(1))+L(' م',' m');if(k<1)el.frame=requestAnimationFrame(tick)}el.frame=requestAnimationFrame(tick)}

 $('sheet').textContent=$('panel').classList.contains('open')?L('إغلاق','Close'):L('التفاصيل','Details')
 if(ready)guidance()
 drawFloor(f)
}
function drawFloor(f){
 const u=+(n>=7),i=n%7,p=splitPath(state.path)[f]
 let g=R(80,70,800,500,'#1c1f24')+R(210,170,540,300,'#25282e')+R(270,230,420,180,'#101216')
 for(let a of [285,504])for(let b of [244,337])g+=R(a,b,171,59,'#16181c')+palm(a+30,b+29)+palm(a+139,b+29)
 for(let r of [44,36,29,8])g+=C(480,320,r,'#101216')
 g+='<g class="arcade-labels">'+T(365,325,L('رواق النخيل','Palm arcade'))+T(595,325,L('رواق الفسيفساء','Mosaic arcade'))+'</g>'
 for(let a=270;a<=690;a+=42)for(let b of [230,410])g+=R(a-4,b-4,8,8,'#6e6f6b')
 for(let b=260;b<410;b+=30)for(let a of [270,690])g+=R(a-4,b-4,8,8,'#6e6f6b')
 g+=R(80,70,190,100)+T(152,125,L('الدرج الغربي','West stairs'))+R(690,70,190,100)+T(802,125,($('closed').checked?L('المصعد مغلق','Lift closed'):L('المصعد الشرقي','East lift')))+R(700,95,40,50,'#25282e')+P('M712 132v-24m-5 6 5-6 5 6m11-6v24m-5-6 5 6 5-6','#9a9b96',2)
 for(let b=88;b<155;b+=8)g+=R(220,b,40,4,'#25282e')
 g+=R(80,350,130,120)+T(145,415,L('استراحة','Lounge'))+R(80,290,130,60,'#25282e')+R(400,470,160,100)
 if(!f)g+=R(450,470,60,100,'#25282e')+T(140,309,L('غرب','West'))+T(538,598,L('جنوب','South gate'))+T(480,648,L('المواقف','Parking'))+palm(315,610)+palm(645,610)
 else g+=T(480,524,L('شرفة البوابة','Gate terrace'))+T(145,324,L('شرفة','Balcony'))
 g+=P('M80 604v8h100v-8M130 612v-5','#9a9b96',2)+T(130,634,L('10 م','10 m'))
 boxes.forEach(([a,b,w,h],j)=>{
 let k=j+7*f,d=$('heat').checked?dist(k):NaN,q=Math.min(4,Math.floor(d/30)),color=q<3?'#0c0d10':'#eceae4',[aa,bb,c,e]=rooms[j]
 g+='<g role="button" class="unit" tabindex="0" aria-pressed="'+(n===k)+'" aria-label="'+roomLabel(room(k))+'" data-room="'+k+'">'+R(a+2,b+2,w-4,h-4,tones[q]||'#25282e',n===k?'#eceae4':'none')+T(a+w/2,b+h/2-3,roomLabel(room(k)),color,'code')+T(a+w/2,b+h/2+20,!$('heat').checked?'':isFinite(d)?d.toFixed(1)+L(' م',' m'):'—',color,'value')+R(c-(aa===c?9:3),e-(aa===c?3:9),aa===c?18:6,aa===c?6:18,'#101216')+'</g>'})
 if(on&&p.length){let d='M'+p.map(v=>v.slice(0,2).join(' ')).join('L');g+=P(d,'#101216',9)+P(d,'#eceae4',3)+C(...p[0].slice(0,2),7,'#101216','#eceae4')}
 let marker=n===null?null:f===u?rooms[i].slice(2):p.length?p.at(-1):null
 if(marker)g+=C(...marker,14,'#0c0d10','#c5ccd4')+C(...marker,8,'#c5ccd4')
 const current=building.points.get(state.here)
 if(current&&current.floor===f&&!state.arrived){
   const [cx,cy]=current.xy
   g+=C(cx,cy,17,'#101216','#eceae4')+C(cx,cy,9,'#eceae4')
 }
 let prev=[...document.querySelectorAll('.unit rect:first-child')].map(v=>v.getAttribute('fill'))
 $('map').innerHTML='<svg viewBox="40 35 880 630" xmlns="http://www.w3.org/2000/svg">'+g+'</svg>'
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.unit rect:first-child').forEach((v,j)=>{if(prev[j])v.animate([{fill:prev[j]},{fill:v.getAttribute('fill')}],{duration:400,easing:'ease'})})
 viewport.render()
}
let previewingFloor=false
const clearRoomPreview=bindMapPreview(value=>{
 const floor=Number(value)>=7?1:0
 if(floor!==f){
  previewingFloor=true
  drawFloor(floor)
  $(floor?'first':'ground').classList.add('preview-floor')
 }
 return $('map').querySelector('[data-room="'+value+'"]')
},()=>{
 if(previewingFloor){
  $('tabs').querySelector('.preview-floor')?.classList.remove('preview-floor')
  drawFloor(f)
  previewingFloor=false
 }
})
function pick(k){
 const oldHeight=$('map').clientHeight
 clearRoomPreview()
 if(trip){origin=state.here;S.value=''}
 trip=null
 n=k
 notice=''
 f=origin?building.points.get(origin).floor:+(k>=7)
 setSheet('medium')
 $('q').blur()
 on=true;clearResults();$('q').value='';draw()
 if(origin)viewport.fit()
 else viewport.focus(boxes[k%7],oldHeight)
 if(!origin)locator.auto()
}
$('ground').onclick=()=>{f=0;draw()};$('first').onclick=()=>{f=1;draw()}
$('lang').onclick=()=>switchLanguage(()=>{
 const open=$('results').childElementCount&&!$('results').inert
 ar=!ar
 setup()
 if(open)results()
})
S.onchange=()=>setOrigin(building.starts[+S.value])
A.onchange=$('closed').onchange=()=>{notice=trip?'update':'';if(state.here)f=building.points.get(state.here).floor;on=true;draw()}
const viewport=mapControls($('map'),pick)
$('in').onclick=()=>viewport.zoom(1.35)
$('out').onclick=()=>viewport.zoom(1/1.35)
$('fit').onclick=()=>viewport.fit()
$('map').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pick(+e.target.dataset.room);document.querySelector('[data-room="'+n+'"]')?.focus()}}
function results(){
 clearResults(true)
 const query=$('q').value.trim().toUpperCase().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632)
 const labs=/^(LABS?|LABORATOR(?:Y|IES)|(?:ال)?مختبر(?:ات)?)/.test(query)
 const classes=/^(CLASSROOMS?|(?:ال)?قاع(?:ة|ات)|A(?![A-Z]))/.test(query)
 const term=query.replace(/LABORATOR(?:Y|IES)|LABS?|CLASSROOMS?/g,'').replace(/[^A-Z0-9]/g,'')
 const rooms=Array.from({length:14},(_,j)=>j).filter(j=>{
  if(labs&&j%7!==6||classes&&j%7===6)return false
  return room(j).replace('-','').includes(term)
 })
 appendSearchGroups(rooms,j=>j%7===6?L('المختبرات','Labs'):L('القاعات الدراسية','Classrooms'),j=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.place=j
  button.textContent=roomLabel(room(j))
  button.onclick=()=>pick(j)
  return button
 },!!query)
 if(!rooms.length)$('results').textContent=L('لا توجد نتائج','No rooms found')
 $('results').scrollTop=0
 return rooms
}
$('q').onfocus=$('q').oninput=results;$('search').onsubmit=e=>{e.preventDefault();let ks=results();if(ks.length===1)pick(ks[0])}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#search'))clearResults()})
document.onkeydown=e=>{if(e.key==='Escape'&&$('results').childElementCount){
  e.preventDefault()
  clearResults()
 }}
function setOrigin(key){
 locator.cancel()
 origin=key
 S.value=building.starts.includes(key)?String(building.starts.indexOf(key)):''
 trip=trip&&n!==null?Navigation.create(key,room(n)):null
 notice='';on=true
 f=building.points.get(key).floor
 setSheet('medium')
 viewport.fit();draw()
}
$('end').onclick=()=>{
 if(trip){origin=state.here;S.value=''}
 locator.cancel()
 n=null;trip=null;notice=''
 setSheet('medium')
 viewport.fit();draw()
}
$('scanHere').onclick=()=>$('scan').click()
$('heat').onchange=draw
$('toggle').onclick=()=>{on=!on;draw()}
setup()

function tripCheckpoint(){
 if(!trip||state.arrived)return null
 return {origin,n,here:state.here,prev:state.prev,stepFree:A.checked,closed:$('closed').checked,on}
}
function resumeTrip(saved,arabic){
 if(!Number.isInteger(saved.n)||saved.n<0||saved.n>=boxes.length*2)return false
 const {here,prev}=saved
 if(!building.points.has(saved.origin)||!building.points.has(here)||here===room(saved.n))return false
 if(prev!==null&&!building.points.has(prev))return false
 const restored=Navigation.create(prev??here,room(saved.n))
 if(prev!==null){
  if(!restored.update().choices.some(c=>c.to===here))return false
  restored.move(here)
 }
 ar=arabic
 origin=saved.origin
 n=saved.n
 trip=restored
 f=building.points.get(here).floor
 A.checked=saved.stepFree===true
 $('closed').checked=saved.closed===true
 on=saved.on!==false
 S.value=building.starts.includes(origin)?String(building.starts.indexOf(origin)):''
 setup()
 return true
}
