const $=id=>document.getElementById(id)
const graph={points:new Map(),edges:[]},pins=[]
function path(line){
 let last
 for(const [name,x,y] of line){
  if(x!==undefined)graph.points.set(name,{xy:[x,y]})
  if(last){
   const [a,b]=graph.points.get(last).xy,[c,d]=graph.points.get(name).xy
   const cost=Math.hypot(a-c,b-d)
   graph.edges.push({a:last,b:name,cost,horizontal:cost,name:last+'-'+name,open:true})
  }
  last=name
 }
}
// Pixel distances rank candidate lines only. They are not surveyed lengths.
path([['W1',157,263],['t1',220,261],['a',328,259],['b',447,258],['c',525,247],['d',592,235],['e',731,230],['t2',844,223],['E1',903,222]])
path([['W2',149,297],['l',181,294],['m1',250,289],['s1',324,291],['m2',399,292],['s2',474,291],['s3',528,290],['q1',623,284],['m3',647,281],['s4',737,277],['q2',819,266],['s5',875,259],['E2',900,258]])
const longCorridors=graph.edges.slice()
path([['N1',324,164],['a'],['s1'],['S1',330,375]])
path([['N2',528,155],['bend',533,186],['c'],['s3'],['S2',534,363]])
path([['N3',726,144],['e'],['s4'],['S3',744,345]])
path([['nw',119,130],['w',128,268],['sw',130,419]])
// Provisional west turn into the upper corridor on the ground drawing only.
path([['w'],['W1']])
const stepEdge=graph.edges.at(-1)
stepEdge.stepFree=false
function pin(code,name,node,x,y,type){pins.push({code,name,node,x,y,type})}
for(let i=1;i<=3;i++){
 pin('N'+i,'جهة شارع المعرفة '+i,'N'+i,[0,324,528,726][i],[0,144,134,124][i],'door')
 pin('S'+i,'جهة الساحة الجنوبية '+i,'S'+i,[0,330,534,744][i],[0,396,384,366][i],'door')
}
pin('E','المدخل الشرقي','E2',926,258,'door')
pin('W1','الغرب · الممر العلوي','W1',153,237,'door')
pin('W2','الغرب · الممر السفلي','W2',153,320,'door')
pin('W','الغرب · درجة بسيطة','w',90,268,'door')
;[['D1','l',179,276],['L1','s1',315,276],['D2','s2',475,269],['D3','d',582,259],['L2','s4',721,249],['D4','s5',875,239]].forEach(([code,node,x,y])=>pin(code,code[0]==='L'?'درج ومصعد':'درج',node,x,y,'stairs'))
pin('1','الديناصور الطويل','m1',249,275,'mark')
pin('2','الديناصور ذو الأشواك','m2',398,274,'mark')
pin('3','ساحة علوم الحاسب','m3',647,256,'mark')
pin('Q1','منطقة القاعات الغربية المعلّمة','q1',629,311,'room')
pin('Q2','منطقة القاعات الشرقية المعلّمة','q2',816,297,'room')
const palette={door:'#ef928b',stairs:'#f1d078',mark:'#c4a2f6',room:'#91d6a4'}
const find=code=>pins.find(p=>p.code===code)
const xy=k=>graph.points.get(k).xy.join(',')
const list=[$('start'),$('end')]
for(const select of list){
 select.add(new Option('اختر نقطة',''))
 for(const p of pins)select.add(new Option(p.name+' · '+p.code,p.code))
 select.onchange=()=>{if(select===list[0])resetFix();mode=0;syncLab();view(1);render()}
}
let mode=0,floor=0,lab=null
const labGroups={Q1:[17,19,23],Q2:[24,26,27]}
const labNumbers=Object.values(labGroups).flat()
const labOptions=new Map(labNumbers.map(number=>['lab'+number,number]))
function syncLab(){
 lab=labOptions.get(list[1].value)??null
 $('query').value=lab?'Lab '+lab:''
 $('lookupError').textContent=''
}
function selectLab(number){
 list[1].value='lab'+number
 list[1].onchange()
 $('query').blur()
}
$('lookup').onsubmit=e=>{
 e.preventDefault()
 const input=$('query').value.trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
 const match=input.match(/^(?:lab|مختبر)?[ -]*([0-9]+)$/i)
 if(match&&labNumbers.includes(Number(match[1])))selectLab(Number(match[1]))
 else{
  list[1].value='';lab=null;render()
  $('lookupError').textContent='المختبر غير مسجّل. اختر رقمًا من القائمة أدناه.'
 }
}
for(const number of labNumbers){
 const group=Object.keys(labGroups).find(k=>labGroups[k].includes(number))
 list[1].add(new Option('Lab '+number+' · منطقة '+group,'lab'+number))
 const btn=document.createElement('button')
 btn.textContent='Lab '+number
 btn.onclick=()=>selectLab(number)
 $('labs').append(btn)
}
const floors=[...document.querySelectorAll('nav button')]
floors.forEach((button,i)=>button.onclick=()=>{
 floor=i;mode=0;resetFix()
 floors.forEach((b,j)=>b.ariaPressed=String(j===i))
 $('ground').hidden=$('compare').hidden=!!floor
 $('upper').hidden=!floor
 document.querySelector('h1').textContent='كلية العلوم · '+button.textContent
 $('map').setAttribute('aria-label','مخطط تقريبي · '+button.textContent)
 view(1);render()
})
function choose(code){
 if(!list[0].value||list[1].value)resetFix()
 if(lab&&find(code).type==='door')list[0].value=code
 else if(!list[0].value||list[1].value){list[0].value=code;list[1].value=''}
 else list[1].value=code
 syncLab()
 render()
}
function directions(nodes){
 const steps=[]
 let crossings=0
 for(let i=1;i<nodes.length-1;i++){
  const k=nodes[i]
  const pin=pins.find(p=>p.node===k&&['mark','stairs'].includes(p.type))
  if(graph.edges.filter(e=>e.a===k||e.b===k).length>2)crossings++
  const [[x0,y0],[x,y],[x1,y1]]=nodes.slice(i-1,i+2).map(key=>graph.points.get(key).xy)
  const cross=(x-x0)*(y1-y)-(y-y0)*(x1-x)
  const dot=(x-x0)*(x1-x)+(y-y0)*(y1-y)
  const landmark=pin?pin.name+' ('+pin.code+')':''
  if(Math.abs(Math.atan2(cross,dot))>Math.PI/3){
   const turn=cross>0?'انعطف يمينًا':'انعطف يسارًا'
   steps.push(turn+(landmark?' قرب '+landmark:crossings?' عند التقاطع رقم '+crossings:' عند المنعطف'))
   crossings=0
  }else if(landmark)steps.push('مرّ بجانب '+landmark)
 }
 return steps
}
function render(){
 if(floor){
  $('photo').setAttribute('opacity',0)
  $('drawing').innerHTML=longCorridors.map(e=>'<polyline points="'+xy(e.a)+' '+xy(e.b)+'" stroke="#7eb4ec" stroke-width="6" stroke-linecap="round"/>').join('')+'<text x="522" y="160">الطابق '+floors[floor].textContent+' · الممران المشتركان</text>'
  return
 }
 Array.from($('labs').children).forEach((btn,i)=>btn.ariaPressed=String(lab===labNumbers[i]))
 const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(lab))
 $('labNote').textContent=lab?'Lab '+lab+' · '+zone+' · '+(zone==='Q1'?'المبنى الأيسر':'المبنى الأيمن')+' · توزيع مؤقت، وموقع الباب غير مؤكد.':'اختر مختبرًا لتوجيهك إلى منطقته. توزيع الأرقام مؤقت، ومواقع الأبواب غير مؤكدة.'
 const a=find(list[0].value),b=find(zone||list[1].value)
 const route=a?.node&&b?.node?routesFrom(graph,a.node)(b.node):null
 $('msg').textContent=!a?'اختر بداية ثم وجهة من الخريطة أو القائمتين. الخطوط تمثل الممرات التي رسمتها.':
 !b?'البداية · '+a.name+' — اختر الوجهة.':!route?'اتصال هذا المدخل بالممر غير مؤكد. لم يُرسم مسار.':
 a===b?'البداية والوجهة متطابقتان.':'معاينة تقريبية بين أقرب نقاط الممر · '+route.nodes.map(k=>pins.find(p=>p.node===k)?.name).filter(Boolean).join(' ← ')+([a,b].some(p=>p.type==='room')?' · موقع الباب غير محدد.':'')
 if(lab){
  const target='Lab '+lab+' · '+zone
  if(!a)$('msg').textContent='اختر مدخلًا من الخريطة أو قائمة «من» لعرض المسار إلى '+target
  else if(route){
   const via=directions(route.nodes)
   $('msg').textContent=(a===b?'البداية في المنطقة نفسها': ['ابدأ من '+a.name+' ('+a.code+')',...via,'منطقة '+target].join(' ← '))+' · ينتهي الخط عند الممر المقابل للمنطقة المؤقتة. موضع الباب غير مؤكد.'
  }
 }
 if(route?.links.includes(stepEdge))$('msg').textContent+=' · تنبيه: درجة بسيطة عند الوصلة الغربية.'
 $('photo').setAttribute('opacity',[0,.55,1][mode])
 $('base').ariaPressed=String(mode===1)
 $('orig').ariaPressed=String(mode===2)
 const labels=[['شارع المعرفة',520,72],['ساحة الكلية',530,444],['الديناصور الطويل',244,204],['الديناصور ذو الأشواك',413,204],['ساحة علوم الحاسب',638,193],['Lab '+labGroups.Q1.join(' · '),630,350],['Lab '+labGroups.Q2.join(' · '),817,336]]
 let g=mode===0?'<path d="M40 98L1020 67 M80 489L999 443" stroke="#20242b" stroke-width="22"/><path d="M165 184L907 147V220L165 256Z M166 304L902 264V342L166 395Z" fill="#191c21" stroke="#34373c"/>'+labels.map(([t,x,y])=>'<text x="'+x+'" y="'+y+'">'+t+'</text>').join(''):''
 for(const edge of graph.edges)g+='<polyline points="'+xy(edge.a)+' '+xy(edge.b)+'" fill="none" stroke="#7eb4ec" stroke-width="6" stroke-linecap="round"/>'
 for(const pin of pins)if(pin.node){
   const [x,y]=graph.points.get(pin.node).xy
   g+='<path d="M'+x+' '+y+'L'+pin.x+' '+pin.y+'" stroke="'+palette[pin.type]+'" stroke-width="1.6" stroke-dasharray="3 2"/>'
 }
 if(route)g+='<polyline id="routeLine" points="'+route.nodes.map(xy).join(' ')+'" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>'
 g+='<path d="M130 267h8v-5h8v-5h8" stroke="#f1d078" fill="none" stroke-width="4"/><text x="72" y="238">درجة بسيطة</text>'
 for(const p of pins){
 if(zone===p.code)g+='<rect data-lab-zone="'+zone+'" x="'+(p.x-54)+'" y="'+(p.y-17)+'" width="108" height="34" rx="10" stroke="#91d6a4" fill="none" stroke-width="2"/>'
 if(p.node){
   const [x,y]=graph.points.get(p.node).xy
   g+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+palette[p.type]+'" stroke="#101216"/>'
 }
 const width=p.type==='room'?94:36
 g+='<g class="pin '+([a,b].includes(p)?'active':'')+'" role="button" tabindex="0" data-code="'+p.code+'" aria-label="'+p.name+' '+p.code+'" transform="translate('+p.x+' '+p.y+')"><title>'+p.name+'</title><rect x="'+(-width/2)+'" y="-12" width="'+width+'" height="24" rx="7" fill="'+palette[p.type]+'"/><text y="5">'+p.code+'</text></g>'
 }
 if(route&&lab){
  const [x,y]=graph.points.get(b.node).xy
  g+='<circle cx="'+x+'" cy="'+y+'" r="8" stroke="#fff" stroke-width="2" fill="#91d6a4" pointer-events="none"/>'
 }
 $('drawing').innerHTML=mode===2?'':g
}
$('clear').onclick=()=>{resetFix();list.forEach(s=>s.value='');syncLab();render()}
$('base').onclick=()=>{mode=mode===1?0:1;render()}
$('orig').onclick=()=>{mode=mode===2?0:2;render()}
const svg=$('map')
let zoom=1,cx=522.5,cy=264.5,drag
function view(z){
 zoom=Math.max(1,Math.min(5,z))
 const w=1045/zoom,h=529/zoom
 cx=Math.max(w/2,Math.min(1045-w/2,cx))
 cy=Math.max(h/2,Math.min(529-h/2,cy))
 const height=h
 svg.setAttribute('viewBox',[cx-w/2,cy-height/2,w,height].join(' '))
}
$('minus').onclick=()=>view(zoom/1.4)
$('plus').onclick=()=>view(zoom*1.4)
$('fit').onclick=()=>view(1)
svg.onwheel=e=>{e.preventDefault();view(zoom*(e.deltaY<0?1.2:1/1.2))}
svg.onpointerdown=e=>{
 if(!e.isPrimary)return
 drag={x:e.clientX,y:e.clientY,cx,cy,s:svg.getScreenCTM().a,code:e.target.closest('.pin')?.dataset.code}
 svg.setPointerCapture(e.pointerId)
}
svg.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.code=null
 cx=drag.cx-dx/drag.s;cy=drag.cy-dy/drag.s;view(zoom)
}
svg.onpointerup=e=>{if(e.isPrimary){if(drag?.code)choose(drag.code);drag=null}}
svg.onpointercancel=()=>drag=null
svg.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.dataset.code){e.preventDefault();choose(e.target.dataset.code)}}
render()
