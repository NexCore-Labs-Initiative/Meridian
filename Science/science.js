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
// Raw image pixels. Walking estimates use the approximate registration scale.
path([['W1',157,263],['t1',220,261],['a',328,259],['b',447,258],['c',525,247],['d',592,235],['csNorth',647,233],['e',731,230],['csDoor',768,228],['t2',844,223],['E1',903,222]])
path([['W2',149,297],['l',181,294],['m1',250,289],['s1',324,291],['m2',399,292],['s2',474,291],['s3',528,290],['q1',623,284],['m3',647,281],['s4',737,277],['glass',777,272],['eastCourt',803,268],['q2',819,266],['physics',854,261],['s5',875,259],['E2',900,258]])
path([['N1',324,164],['a'],['liftWest',326,275],['s1'],['hall',327,333],['S1',330,375]])
path([['N2',528,155],['bend',533,186],['c'],['s3'],['S2',534,363]])
path([['N3',726,144],['e'],['liftEast',734,254],['s4'],['S3',744,345]])
path([['nw',119,130],['w',128,268],['sw',130,419]])
// Field observations on one level. Distances and entrances remain approximate.
path([['hall'],['admin',308,333]])
path([['hall'],['math',346,333]])
path([['csNorth'],['court',647,257],['m3']])
// Provisional west turn into the upper corridor on the ground drawing only.
path([['w'],['W1']])
const stepEdge=graph.edges.at(-1)
stepEdge.stepFree=false
function pin(code,name,node,x,y,type){pins.push({code,name,node,x,y,type})}
for(let i=1;i<=3;i++){
 pin('N'+i,'جهة شارع المعرفة '+i,'N'+i,[0,324,528,726][i],[0,144,134,124][i],'door')
 pin('S'+i,'جهة الساحة الجنوبية '+i,'S'+i,[0,330,534,744][i],[0,396,384,366][i],'door')
}
pin('EN','المخرج الشرقي نحو شارع المعرفة','E1',926,222,'door')
pin('E','المخرج الشرقي نحو ساحة الكلية','E2',926,258,'door')
pin('W1','الممر الشمالي الغربي','W1',153,237,'door')
pin('W2','الممر الجنوبي الغربي','W2',153,320,'door')
pin('W','المدخل الغربي · درجة واحدة','w',90,268,'door')
;[['D1','l',179,276],['L1','liftWest',315,276],['D2','s2',475,269],['D3','d',582,259],['L2','liftEast',721,249],['D4','s5',875,239]].forEach(([code,node,x,y])=>pin(code,code[0]==='L'?'درج ومصعد':'درج',node,x,y,'stairs'))
pin('1','الديناصور الطويل','m1',249,275,'mark')
pin('2','الديناصور ذو الأشواك','m2',398,274,'mark')
pin('3','ساحة علوم الحاسب','court',647,256,'mark')
pin('Q1','منطقة المختبرات الغربية','q1',629,311,'room')
pin('Q2','منطقة المختبرات الشرقية','q2',816,297,'room')
pin('4','الساحة الشرقية · الجلسات الزرقاء','eastCourt',805,250,'mark')
const fieldPlaces={
 ADM:['إدارة الكلية','College administration','admin'],
 MAT:['قسم الرياضيات','Department of Mathematics','math'],
 GEO:['مختبرات علوم الأرض','Earth Science laboratories','b'],
 CS:['قسم علوم الحاسب الآلي','Department of Computer Science','csDoor'],
 STAT:['قسم الإحصاء','Department of Statistics','t2'],
 GL:['ورشة الزجاج','Glass workshop','glass'],
 PHY:['مختبرات الفيزياء','Physics laboratories','physics']
}
for(const [code,[name,,node]] of Object.entries(fieldPlaces))
 pin(code,name,node,...graph.points.get(node).xy,'room')
const find=code=>pins.find(p=>p.code===code)
const list=[$('start'),$('end')]
for(const select of list){
 select.add(new Option('اختر نقطة',''))
 for(const p of pins)select.add(new Option(p.name+' · '+p.code,p.code))
 select.onchange=()=>{if(select===list[0])clearScanOrigin();syncLab();frameSelection()}
}
let lab=null
const labGroups={Q1:[17,19,23],Q2:[24,26,27]}
const labNumbers=Object.values(labGroups).flat()
const labOptions=new Map(labNumbers.map(number=>['lab'+number,number]))
function syncLab(){
 closeSearch()
 if($('panel').dataset.size==='mini')setSheet('medium')
 lab=labOptions.get(list[1].value)??null
 $('query').value=lab?labName(lab):list[1].value?nameOf(find(list[1].value))+' · '+displayDigits(list[1].value):''
 $('lookupError').textContent=''
}
function selectLab(number){
 list[1].value='lab'+number
 list[1].onchange()
 $('query').blur()
}
$('lookup').onsubmit=e=>{
 e.preventDefault()
 if(suggestions())$('results').querySelector('button[data-place]')?.click()
}
for(const number of labNumbers){
 const group=Object.keys(labGroups).find(k=>labGroups[k].includes(number))
 list[1].add(new Option(labName(number)+' · '+group,'lab'+number))
 const btn=document.createElement('button')
 btn.textContent=labName(number)
 btn.onclick=()=>selectLab(number)
 $('labs').append(btn)
}
function choose(code){
 if(!list[0].value||list[1].value||(lab&&find(code).type==='door'))clearScanOrigin()
 if((!list[0].value&&list[1].value)||(lab&&find(code).type==='door'))list[0].value=code
 else if(!list[0].value||list[1].value){list[0].value=code;list[1].value=''}
 else list[1].value=code
 syncLab()
 frameSelection()
}
let tripKey='',stepIndex=0
function guidance(route,a,b,zone){
 const key=route?list.map(s=>s.value).join(':'):''
 const changed=key!==tripKey
 if(changed){
  stepIndex=0
  tripKey=key
 }
 $('guide').hidden=!route
 if(!route)return
 const {nodes,links}=route
 const target=lab?L('منطقة المختبرات ','Lab zone ')+zone:nameOf(b)+' · '+b.code
 const steps=[]
 if(nodes.length>1){
  const [x,y]=planPoints[nodes[0]], [u,v]=planPoints[nodes[1]]
  const heading=u>x?L('شرقًا','east'):u<x?L('غربًا','west'):v>y?L('جنوبًا','south'):L('شمالًا','north')
  steps.push({at:0,icon:u>x?'→':u<x?'←':v>y?'↓':'↑',text:L('من ','From ')+a.code+L(' اتجه ',' head ')+heading})
 }
 let crossings=0
 for(let i=1;i<nodes.length-1;i++){
  const k=nodes[i]
  const pin=pins.find(p=>p.node===k&&['mark','stairs'].includes(p.type))
  if(graph.edges.filter(e=>e.a===k||e.b===k).length>2)crossings++
  const [[x0,y0],[x,y],[x1,y1]]=nodes.slice(i-1,i+2).map(n=>planPoints[n])
  const cross=(x-x0)*(y1-y)-(y-y0)*(x1-x)
  const landmark=pin?nameOf(pin)+' · '+pin.code:''
  if(cross){
   const where=landmark?L(' قرب ',' near ')+landmark:L(' عند التقاطع ',' at junction ')+crossings
   steps.push({at:i,icon:cross>0?'↱':'↰',text:(cross>0?L('انعطف يمينًا','Turn right'):L('انعطف يسارًا','Turn left'))+where})
   crossings=0
  }else if(pin)steps.push({at:i,icon:'↑',text:L('مرّ بجانب ','Pass ')+landmark})
 }
 steps.push({at:nodes.length-1,icon:'◎',text:nodes.length===1?L('البداية والوجهة في المنطقة نفسها','Start and destination share a zone'):L('نهاية المسار عند ','Route ends at ')+target})
 const distance=route.cost*reference.metresPerPixel
 const minutes=Math.max(1,Math.ceil(distance/1.25/60))
 $('tripStats').textContent=displayDigits(distance?L('حوالي ','Est. ')+Math.max(1,Math.round(distance))+L(' م · ',' m · ')+minutes+L(' د',' min'):L('نفس النقطة','Same point'))
 $('routeNote').textContent=[links.includes(stepEdge)?L('درجة عند الوصلة الغربية','Step at west passage'):'',[a,b].some(p=>fieldPlaces[p.code])?L('مواقع المداخل تقريبية.','Entrance locations are approximate.'):'',lab?L('ينتهي المسار عند المنطقة فقط. موقع باب المختبر غير مؤكّد.','Zone only. Lab door unverified.'):''].filter(Boolean).join(' · ')
 $('previousStep').textContent=L('السابق','Previous')
 $('tripProgress').ariaLabel=L('خطوات المسار','Route steps')
 $('tripProgress').max=steps.length
 function show(){
  const step=steps[stepIndex],next=steps[stepIndex+1]
  $('stepCount').textContent=displayDigits((stepIndex+1)+' / '+steps.length)
  $('tripProgress').value=stepIndex+1
  $('turnIcon').textContent=step.icon
  $('cue').textContent=displayDigits(step.text)
  $('previousStep').disabled=!stepIndex
  $('previousStep').hidden=steps.length===1
  $('nextStep').textContent=next?L('التالي','Next'):L('إنهاء','Finish')
  $('activeLeg')?.remove()
  const line=$('routeLine')
  if(line&&next){
   const leg=line.cloneNode(false)
   leg.id='activeLeg'
   leg.setAttribute('points',nodes.slice(step.at,next.at+1).map(n=>planPoints[n].join(',')).join(' '))
   line.after(leg)
  }
 }
 $('previousStep').onclick=()=>{if(stepIndex){stepIndex--;show()}}
 $('nextStep').onclick=()=>{
  if(stepIndex<steps.length-1){stepIndex++;show();return}
  list[1].value=''
  list[1].onchange()
 }
 show()
 if(changed)$('panel').scrollTop=0
}
function render(){
 Array.from($('labs').children).forEach((btn,i)=>btn.ariaPressed=String(lab===labNumbers[i]))
 const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(lab))
 const a=find(list[0].value),b=find(zone||list[1].value)
 const route=a?.node&&b?.node?routesFrom(graph,a.node)(b.node):null
 updatePanel(a,b,route,zone)
 updatePlaceActions()
 $('drawing').innerHTML=floorPlan(a,b,route,lab,zone)
 guidance(route,a,b,zone)
}
$('clear').onclick=()=>{
 stopZoom()
 const before=svg.getBoundingClientRect()
 setSheet('medium')
 manualOpen=false
 resetFix()
 clearScanOrigin()
 list.forEach(s=>s.value='')
 syncLab()
 render()
 if(phoneMap.matches)compensateSheet(before,svg.getBoundingClientRect())
 overview(true)
}
const svg=$('plan')
let zoom=1,cx=522.5,cy=264.5,mapDrag
function view(z){
 zoom=Math.max(1,Math.min(5,z))
 const w=1045/zoom,h=529/zoom
 cx=Math.max(w/2,Math.min(1045-w/2,cx))
 cy=Math.max(h/2,Math.min(529-h/2,cy))
 svg.setAttribute('viewBox',[cx-w/2,cy-h/2,w,h].join(' '))
 svg.dispatchEvent(new Event('viewchange'))
}
const phoneMap=matchMedia('(max-width:720px) and (orientation:portrait)')
function overview(animate=false){
 const z=phoneMap.matches?1.12:1
 const center=phoneMap.matches?[502,264.5]:[522.5,264.5]
 if(animate&&phoneMap.matches)easeZoom(z,null,center)
 else{[cx,cy]=center;view(z)}
}
// Keep the map in place as the sheet changes the available screen height.
function compensateSheet(before,after){
 const shift=before.top-after.top+(before.height-after.height)/2
 if(shift&&!motion.matches){
  panelShift=svg.animate([{translate:'0 '+shift+'px'},{translate:'0 0'}],
   {duration:360,easing:'cubic-bezier(.2,.7,.3,1)'})
 }
}
function frameSelection(){
 stopZoom()
 const before=svg.getBoundingClientRect()
 render()
 if(followPosition())return
 if(!phoneMap.matches){view(1);fitRoute();return}
 const after=svg.getBoundingClientRect()
 compensateSheet(before,after)
 if($('routeLine'))return fitRoute(true)
 const pin=svg.querySelector('.pin[aria-pressed=true] > rect')
 if(!pin)return overview(true)
 const b=pin.getBBox()
 const unit=Math.min(after.width/1045,after.height/529)
 const target=Math.min(2.15,after.width/unit/(b.width+90),after.height/unit/(b.height+90))
 easeZoom(target,null,[b.x+b.width/2,b.y+b.height/2])
}
let zoomFrame,zoomGoal,panelShift
function stopZoom(){
 panelShift?.cancel()
 cancelAnimationFrame(zoomFrame)
 zoomGoal=undefined
}
function easeZoom(target,anchor,center){
 if(center)cancelAnimationFrame(zoomFrame)
 else stopZoom()
 const x0=cx,y0=cy
 const initial=zoom,start=performance.now()
 const goal=zoomGoal=Math.max(1,Math.min(5,target))
 const duration=center?360:anchor?160:300
 function tick(now){
  const t=motion.matches?1:Math.min(1,Math.max(0,(now-start)/duration))
  const z=t===1?goal:goal+(initial-goal)*(1-t)**3
  if(anchor)scaleAt(z,anchor)
  else{
   if(center){
    const progress=1-(1-t)**3
    cx=x0+(center[0]-x0)*progress
    cy=y0+(center[1]-y0)*progress
   }else if(following&&displayPoint)[cx,cy]=displayPoint
   view(z)
  }
  if(t<1)zoomFrame=requestAnimationFrame(tick)
  else zoomGoal=undefined
 }
 tick(start)
}
$('minus').onclick=()=>easeZoom((zoomGoal??zoom)/1.4)
$('plus').onclick=()=>easeZoom((zoomGoal??zoom)*1.4)
$('fit').onclick=()=>{pauseCenter();stopZoom();if(phoneMap.matches)overview(true);else easeZoom(1)}
function fitRoute(animate=false){
 if(!animate&&svg.clientWidth>680)return
 const line=$('routeLine')
 if(!line)return
 const bounds=[line,...svg.querySelectorAll('.pin[aria-pressed=true],.pin[data-lab-zone]')].map(el=>el.getBBox())
 const left=Math.min(...bounds.map(b=>b.x)),right=Math.max(...bounds.map(b=>b.x+b.width))
 const top=Math.min(...bounds.map(b=>b.y)),bottom=Math.max(...bounds.map(b=>b.y+b.height))
 const center=[(left+right)/2,(top+bottom)/2]
 const unit=Math.min(svg.clientWidth/1045,svg.clientHeight/529)
 const z=Math.min(2.35,svg.clientWidth/unit/(right-left+65),svg.clientHeight/unit/(bottom-top+65))
 if(animate)easeZoom(z,null,center)
 else{[cx,cy]=center;view(z)}
}
const fingers=new Map()
function gesture(){
 const [a,b]=[...fingers.values()]
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a
}
function scaleAt(z,from,to=from){
 pauseCenter()
 const m=svg.getScreenCTM()
 const s=m.a*Math.max(1,Math.min(5,z))/zoom
 const rect=svg.getBoundingClientRect()
 cx=(from.x-m.e)/m.a-(to.x-rect.left-rect.width/2)/s
 cy=(from.y-m.f)/m.a-(to.y-rect.top-rect.height/2)/s
 view(z)
}
svg.onwheel=e=>{
 e.preventDefault()
 easeZoom((zoomGoal??zoom)*(e.deltaY<0?1.2:1/1.2),{x:e.clientX,y:e.clientY})
}
svg.onpointerdown=e=>{
 if(e.button!==0)return
 stopZoom()
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 mapDrag=fingers.size===1?{...gesture(),code:e.target.closest('.pin')?.dataset}:null
 svg.setPointerCapture(e.pointerId)
}
svg.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 const before=gesture()
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const after=gesture()
 if(mapDrag&&Math.hypot(after.x-mapDrag.x,after.y-mapDrag.y)<=5)return
 if(mapDrag&&Math.hypot(after.x-mapDrag.x,after.y-mapDrag.y)>5)mapDrag=null
 scaleAt(before.d>1?zoom*after.d/before.d:zoom,before,after)
}
svg.onpointerup=e=>{
 if(fingers.delete(e.pointerId)&&mapDrag?.code)activate(mapDrag.code)
 mapDrag=null
}
svg.onpointercancel=svg.onlostpointercapture=e=>{if(fingers.delete(e.pointerId))mapDrag=null}
function activate(data){if(data.lab)selectLab(+data.lab);else if(data.code)choose(data.code)}
svg.onkeydown=e=>{
 if(!['Enter',' '].includes(e.key)||!e.target.matches('.pin'))return
 e.preventDefault()
 const {lab,code}=e.target.dataset
 activate({lab,code})
 // The map was redrawn, so return keyboard focus to the replacement pin.
 const selector=lab?'[data-lab="'+lab+'"]':'[data-code="'+code+'"]'
 svg.querySelector(selector)?.focus({preventScroll:true})
}
function updateDetail(){
 const scale=Math.min(svg.clientWidth/1045,svg.clientHeight/529)*zoom
 svg.classList.toggle('compact',scale<.72)
}
new ResizeObserver(updateDetail).observe(svg)
svg.addEventListener('viewchange',updateDetail)
bindUI()
render()
if(phoneMap.matches)overview()
phoneMap.addEventListener('change',()=>{if($('panel').hidden){stopZoom();overview()}})
