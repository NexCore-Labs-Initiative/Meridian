const rooms=[[315,200,315,170],[480,200,480,170],[645,200,645,170],[720,320,750,320],[640,440,640,470],[320,440,320,470],[240,265,210,265]]
const ring=[[240,200],...rooms.slice(0,3),[720,200],rooms[3],[720,440],rooms[4],[480,440],rooms[5],[240,440],[240,320],rooms[6]]
const id=(i,l)=> (i===6?'LAB-':'A-')+(l+1)+'0'+(i===6?1:i+1)
const len=p=>p.reduce((d,v,i)=>i?d+Math.hypot(v[0]-p[i-1][0],v[1]-p[i-1][1]):0,0)
function arc(a,b){let ways=[1,-1].map(k=>{let p=[ring[a]];for(let j=a;j!==b;){j=(j+k+ring.length)%ring.length;p.push(ring[j])}return p});return len(ways[0])<=len(ways[1])?ways[0]:ways[1]}
function journey(n,s,lift){
let i=n%7,u=n>=7,d=ring.indexOf(rooms[i]),start=s===2?11:8,pre=[[[480,617],[480,570]],[[480,570]],[[80,320]]][s],door=rooms[i].slice(2),h=lift?4:0,c=[lift?720:240,170]
return u?[[...pre,...arc(start,h),c],[c,...arc(h,d),door]]:[[...pre,...arc(start,d),door],[]]}
const $=k=>document.getElementById(k),S=$('start'),A=$('lift'),L=(a,b)=>ar?a:b
let ar=false,f=0,n=3,on=true,z=1,x=0,y=0
const tones=['#c5d4d8','#8eacb4','#5b8490','#355e6c','#1c3d48']
const boxes=[[270,70,110,100],[380,70,200,100],[580,70,110,100],[750,170,130,300],[560,470,320,100],[80,470,320,100],[80,170,130,120]]
const room=k=>id(k%7,+(k>=7)),dist=k=>journey(k,+S.value,A.checked).reduce((d,p)=>d+len(p),0)/10
const R=(a,b,w,h,c='#1c1f24',stroke='#eceae438')=>'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+stroke+'"/>'
const T=(a,b,t,c='#9a9b96',cl='')=>'<text class="'+cl+'" x="'+a+'" y="'+b+'" text-anchor="middle" fill="'+c+'">'+t+'</text>'
const C=(a,b,r,c='none',stroke='#eceae438')=>'<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'"/>'
const P=(d,c='#eceae438',w=1)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
function palm(a,b){let g=C(a,b,20);for(let j=0;j<12;j++)g+='<path transform="translate('+a+' '+b+') rotate('+j*30+')" d="M0 0 Q-8 -9 0 -23 Q6 -9 0 0" fill="#eceae40c" stroke="#eceae448"/>';return g}
function setup(){
 document.documentElement.lang=ar?'ar':'en'
 let v=S.value;S.innerHTML=[L('المواقف','Parking'),L('بوابة الجنوب','South gate'),L('المدخل الغربي','West entrance')].map((t,j)=>'<option value="'+j+'">'+t+'</option>').join('');S.value=v||0
 for(let [k,t] of Object.entries({lang:L('English','العربية'),ground:L('الأرضي','Ground'),first:L('الأول','First'),heading:L('مبنى فناء النخيل','Palm Court'),tag:L('مبنى مريديان الأكاديمي','MAB 02  /  Floor plan'),key:L('مسافة المشي الأفقية (م)','Horizontal distance (m)'),from:L('الانطلاق من','Start from'),step:L('دون درجات','Step-free route'),distance:L('المسافة الأفقية','Horizontal distance'),pathLabel:L('المسار','Route'),note:L('مبنى افتراضي للتجربة فقط.','Fictional building · Design study'),prior:L('المخطط السابق','Compare MAB 01')}))$(k).textContent=t
 $('q').placeholder=L('ابحث عن قاعة','Search rooms');$('q').setAttribute('aria-label',$('q').placeholder)
 for(let [k,t] of Object.entries({in:L('تكبير','Zoom in'),out:L('تصغير','Zoom out'),fit:L('احتواء','Fit map')})){$(k).title=t;$(k).setAttribute('aria-label',t)}
 $('ramp').innerHTML=tones.map(c=>'<i style="background:'+c+'"></i>').join('')
 draw()
}
function draw(){
 const u=+(n>=7),i=n%7,paths=journey(n,+S.value,A.checked),p=paths[f],names=[L('الشمال','North arcade'),L('رواق الفسيفساء','Mosaic arcade'),L('رواق البوابة','Gate arcade'),L('رواق النخيل','Palm arcade')],loc=[0,0,0,1,2,2,3]
 $('tabs').classList.toggle('first',!!f);['ground','first'].forEach((k,j)=>$(k).setAttribute('aria-pressed',j===f))
 $('sel').textContent=i===6?L('مختبر','Laboratory'):L('قاعة دراسية','Classroom')
 $('code').textContent=room(n);$('where').textContent=$(['ground','first'][u]).textContent+' · '+names[loc[i]]
 let m=dist(n),el=$('meters'),old=parseFloat(el.value)
 cancelAnimationFrame(el.frame)
 if(!isFinite(old)||matchMedia('(prefers-reduced-motion: reduce)').matches)el.value=m.toFixed(1)+' m'
 else {let start=performance.now();function tick(t){let k=Math.min(1,Math.max(0,(t-start)/400));el.value=(old+(m-old)*(1-(1-k)**3)).toFixed(1)+' m';if(k<1)el.frame=requestAnimationFrame(tick)}el.frame=requestAnimationFrame(tick)}
 $('action').textContent=!on?L('إظهار المسار','Show route'):f!==u?L('عرض الوجهة','View destination'):L('إخفاء المسار','Hide route')
 $('sheet').textContent=$('panel').classList.contains('open')?L('إغلاق','Close'):L('التفاصيل','Details')
 let seq=[S.selectedOptions[0].text]
 for(let j=0;j<=u;j++){for(let v of paths[j]){let k=ring.indexOf(v);if(k>=0&&![0,4,6,10].includes(k)){let name=names[k<4?0:k<6?1:k<10?2:3];if(seq.at(-1)!==name)seq.push(name)}}if(!j&&u)seq.push(A.checked?L('المصعد الشرقي','East lift'):L('الدرج الغربي','West stairs'))}
 seq.push(room(n));$('steps').innerHTML=on?seq.map((a,j)=>'<li><span>0'+(j+1)+'</span>'+a+'</li>').join(''):'';$('pathLabel').hidden=!on
 let g=R(80,70,800,500,'#1c1f24')+R(210,170,540,300,'#25282e')+R(270,230,420,180,'#101216')
 for(let a of [285,504])for(let b of [244,337])g+=R(a,b,171,59,'#16181c')+palm(a+30,b+29)+palm(a+139,b+29)
 for(let r of [44,36,29,8])g+=C(480,320,r,'#101216')
 g+=T(365,325,L('رواق النخيل','Palm arcade'))+T(595,325,L('رواق الفسيفساء','Mosaic arcade'))
 for(let a=270;a<=690;a+=42)for(let b of [230,410])g+=R(a-4,b-4,8,8,'#6e6f6b')
 for(let b=260;b<410;b+=30)for(let a of [270,690])g+=R(a-4,b-4,8,8,'#6e6f6b')
 g+=R(80,70,190,100)+T(152,125,L('الدرج الغربي','West stairs'))+R(690,70,190,100)+T(802,125,L('المصعد الشرقي','East lift'))+R(700,95,40,50,'#25282e')+P('M712 132v-24m-5 6 5-6 5 6m11-6v24m-5-6 5 6 5-6','#9a9b96',2)
 for(let b=88;b<155;b+=8)g+=R(220,b,40,4,'#25282e')
 g+=R(80,350,130,120)+T(145,415,L('استراحة','Lounge'))+R(80,290,130,60,'#25282e')+R(400,470,160,100)
 if(!f)g+=R(450,470,60,100,'#25282e')+T(140,309,L('غرب','West'))+T(538,598,L('جنوب','South gate'))+T(480,648,L('المواقف','Parking'))+palm(315,610)+palm(645,610)
 else g+=T(480,524,L('شرفة البوابة','Gate terrace'))+T(145,324,L('شرفة','Balcony'))
 g+=P('M80 604v8h100v-8M130 612v-5','#9a9b96',2)+T(130,634,'10 m')
 boxes.forEach(([a,b,w,h],j)=>{
 let k=j+7*f,d=dist(k),q=Math.min(4,Math.floor(d/30)),color=q<3?'#0c0d10':'#eceae4',[aa,bb,c,e]=rooms[j]
 g+='<g role="button" class="unit" tabindex="0" aria-pressed="'+(n===k)+'" aria-label="'+room(k)+'" data-room="'+k+'">'+R(a+2,b+2,w-4,h-4,tones[q],n===k?'#eceae4':'none')+T(a+w/2,b+h/2-3,room(k),color,'code')+T(a+w/2,b+h/2+20,d.toFixed(1)+' m',color,'value')+R(c-(aa===c?9:3),e-(aa===c?3:9),aa===c?18:6,aa===c?6:18,'#101216')+'</g>'})
 if(on&&p.length){let d='M'+p.map(v=>v.slice(0,2).join(' ')).join('L');g+=P(d,'#101216',9)+P(d,'#eceae4',3)+C(...p[0],7,'#101216','#eceae4')}
 let marker=f===u?rooms[i].slice(2):p.length?p.at(-1):null
 if(marker)g+=C(...marker,14,'#0c0d10','#c5ccd4')+C(...marker,8,'#c5ccd4')
 let prev=[...document.querySelectorAll('.unit rect:first-child')].map(v=>v.getAttribute('fill'))
 $('map').innerHTML='<svg viewBox="40 35 880 630" xmlns="http://www.w3.org/2000/svg">'+g+'</svg>'
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.unit rect:first-child').forEach((v,j)=>{if(prev[j])v.animate([{fill:prev[j]},{fill:v.getAttribute('fill')}],{duration:400,easing:'ease'})})
 transform()
}
function transform(){$('map').firstChild.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'}
function zoom(k){z=Math.max(1,Math.min(4,k));if(z===1)x=y=0;transform()}
function pick(k){n=k;f=+(n>=7);on=true;$('results').replaceChildren();$('q').value='';draw()}
$('ground').onclick=()=>{f=0;draw()};$('first').onclick=()=>{f=1;draw()}
$('lang').onclick=()=>{ar=!ar;setup()};$('sheet').onclick=()=>{$('panel').classList.toggle('open');$('panel').scrollTop=0;draw()}
S.onchange=A.onchange=()=>{f=0;on=true;draw()}
$('action').onclick=()=>{if(on&&f!==+(n>=7))f=+(n>=7);else on=!on;$('panel').classList.remove('open');$('panel').scrollTop=0;draw()}
$('in').onclick=()=>zoom(z*1.35);$('out').onclick=()=>zoom(z/1.35);$('fit').onclick=()=>zoom(1)
let drag,moved=false
$('map').onpointerdown=e=>{drag=[e.clientX,e.clientY,x,y];moved=false}
window.onpointermove=e=>{if(!drag||z===1)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)>4)moved=true;let limit=(v,b)=>Math.max(-b,Math.min(v,b));x=limit(drag[2]+dx,$('map').clientWidth*(z-1)/2);y=limit(drag[3]+dy,$('map').clientHeight*(z-1)/2);transform()}
window.onpointerup=window.onpointercancel=()=>drag=null
$('map').onclick=e=>{let r=e.target.closest('.unit');if(r&&!moved)pick(+r.dataset.room)}
$('map').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pick(+e.target.dataset.room);document.querySelector('[data-room="'+n+'"]').focus()}}
function results(){let v=$('q').value.toUpperCase().replace(/[^A-Z0-9]/g,''),ks=Array.from({length:14},(_,j)=>j).filter(j=>room(j).replace('-','').includes(v));$('results').innerHTML=ks.map(j=>'<button type=button onclick="pick('+j+')">'+room(j)+'</button>').join('')||'<div style="padding:12px">'+L('لا نتائج','No rooms found')+'</div>';return ks}
$('q').onfocus=$('q').oninput=results;$('search').onsubmit=e=>{e.preventDefault();let ks=results();if(ks.length===1)pick(ks[0])}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('form'))$('results').replaceChildren()})
document.onkeydown=e=>{if(e.key==='Escape')$('results').replaceChildren()}
setup()
