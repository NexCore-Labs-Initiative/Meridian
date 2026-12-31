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
 for(const select of list)select.add(new Option(labName(number)+' · '+group,'lab'+number))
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
// Legacy north-up fallback when the optional engine bundle is unavailable.
const reference=window.MeridianLive?.registration??{lat:23.5918845,lon:58.1678281,x:537,y:307,metresPerPixel:20/66}
let liveCore,applyProgress
try{liveCore=window.MeridianLive?.connect(graph,reference,planPoints)}
catch{console.warn('Core unavailable. Using manual routes.')}
function resetProgress(){
 stepDistance=stepIndex=0
}
function releaseTracking(){
 const restore=liveCore?.stop()
 if(restore)resetProgress()
 if(tripKey)render()
}
// Manual progress is separate from the device-location marker.
let stepFrame,stepDistance=0,trackingStep=false
function followStep(nodes,at,until,animate){
 cancelAnimationFrame(stepFrame)
 const marker=$('stepMarker'),line=$('routeLine')
 const points=nodes.map(key=>planPoints[key])
 let destination=0
 for(let i=1;i<=at;i++){
  const [x,y]=points[i],prev=points[i-1]
  destination+=Math.hypot(x-prev[0],y-prev[1])
 }
 function place(distance){
  stepDistance=distance
  const {x,y}=distance===destination
   ?{x:points[at][0],y:points[at][1]}:line.getPointAtLength(distance)
  marker.setAttribute('transform','translate('+x+' '+y+')')
  return {x,y}
 }
 marker.removeAttribute('display')
 if(!animate){place(destination);return}
 stopZoom()
 const start=performance.now(),from=stepDistance,z0=zoom
 const origin=place(from)
 const offsetX=cx-origin.x,offsetY=cy-origin.y
 const leg=points.slice(at,until+1)
 // Fit the current segment in screen coordinates, respecting manual rotation.
 const rotated=leg.map(([x,y])=>rotateOffset(x,y,rotation))
 const xs=rotated.map(p=>p.x),ys=rotated.map(p=>p.y)
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
 const center=rotateOffset((left+right)/2,(top+bottom)/2,-rotation)
 const w=svg.clientWidth,h=svg.clientHeight,unit=Math.min(w/1045,h/529)
 const goal=Math.max(.65,Math.min(phoneMap.matches?2.8:2.1,
  Math.max(1,w-74)/unit/Math.max(1,right-left),
  Math.max(1,h-76)/unit/Math.max(1,bottom-top)))
 const duration=Math.min(720,420+Math.abs(destination-from)*.85)
 const follow=!following
 trackingStep=follow
 function tick(now){
  const t=motion.matches?1:Math.max(0,Math.min(1,(now-start)/duration))
  const k=t*t*(3-2*t)
  const pos=place(t===1?destination:from+(destination-from)*k)
  if(trackingStep&&!following){
   cx=pos.x+offsetX*(1-k)+(center.x-points[at][0])*k
   cy=pos.y+offsetY*(1-k)+(center.y-points[at][1])*k
   view(z0+(goal-z0)*k)
  }
  if(t<1)stepFrame=requestAnimationFrame(tick)
  else trackingStep=false
 }
 tick(start)
}
let tripKey='',stepIndex=0,navigating=false
function guidance(route,a,b,zone){
 cancelAnimationFrame(stepFrame)
 trackingStep=false
 const key=route?list.map(s=>s.value).join(':'):''
 applyProgress=null
 const changed=key!==tripKey
 if(changed){
  stepDistance=0
  navigating=false
  stepIndex=0
  tripKey=key
 }
 $('guide').hidden=!route
 const centerStep=$('stepCenter')
 centerStep.ariaLabel=L('العودة للخطوة الحالية','Back to current step')
 if(!route||!navigating)centerStep.hidden=true
 if(!route){updateDetail();return}
 const {nodes,links}=route
 const target=lab?L('منطقة المختبرات ','Lab zone ')+zone:nameOf(b)+' · '+b.code
 const steps=[]
 if(nodes.length>1){
  const [x,y]=planPoints[nodes[0]], [u,v]=planPoints[nodes[1]]
  const heading=u>x?L('شرقًا','east'):u<x?L('غربًا','west'):v>y?L('جنوبًا','south'):L('شمالًا','north')
  steps.push({at:0,icon:u>x?'→':u<x?'←':v>y?'↓':'↑',text:(route.origin?L('مسار جديد، اتجه ','Rerouted. Head '):L('من ','From ')+a.code+L(' اتجه ',' head '))+heading})
 }
 let crossings=0
 for(let i=1;i<nodes.length-1;i++){
  const k=nodes[i]
  const pin=pins.find(p=>p.node===k&&['mark','stairs'].includes(p.type))
  if(graph.edges.filter(e=>e.a===k||e.b===k).length>2)crossings++
  const [[x0,y0],[x,y],[x1,y1]]=nodes.slice(i-1,i+2).map(n=>planPoints[n])
  const cross=(x-x0)*(y1-y)-(y-y0)*(x1-x)
  const landmark=pin?nameOf(pin)+' · '+pin.code:''
  const cue=liveCore&&MeridianLive.scienceLandmark(nodes[i-1],k,nodes[i+1],cross>0?'right':cross<0?'left':'straight')
  if(cue&&(cross||pin||k==='hall')){
   steps.push({at:i,icon:cross>0?'↱':cross<0?'↰':'↑',text:L(cue.ar,cue.en)})
   if(cross)crossings=0
  }else if(cross){
   const where=landmark?L(' قرب ',' near ')+landmark:L(' عند التقاطع ',' at junction ')+crossings
   steps.push({at:i,icon:cross>0?'↱':'↰',text:(cross>0?L('انعطف يمينًا','Turn right'):L('انعطف يسارًا','Turn left'))+where})
   crossings=0
  }else if(pin)steps.push({at:i,icon:'↑',text:L('مرّ بجانب ','Pass ')+landmark})
 }
 steps.push({at:nodes.length-1,icon:'✓',text:nodes.length===1?L('البداية والوجهة في المنطقة نفسها','Start and destination share a zone'):L('وصلت إلى ','You have reached ')+target})
 const remaining=nodes.map((_,i)=>links.slice(i).reduce((sum,edge)=>sum+edge.cost,0)*reference.metresPerPixel)
 function tripEstimate(at,distance=remaining[at]){
  if(!distance)return navigating?L('المتبقي 0 م · 0 د','0 m · 0 min left'):L('نفس النقطة','Same point')
  const seconds=Math.ceil(distance/1.25)
  const time=navigating&&seconds<60?seconds+L(' ث',' sec'):Math.ceil(seconds/60)+L(' د',' min')
  const stats=Math.max(1,Math.round(distance))+L(' م · ',' m · ')+time
  return navigating?L('المتبقي '+stats,stats+' left'):L('حوالي ','Est. ')+stats
 }
 $('routeNote').textContent=[links.some(link=>link.name===stepEdge.name)?L('درجة عند الوصلة الغربية','Step at west passage'):'',[a,b].some(p=>fieldPlaces[p.code])?L('مواقع المداخل تقريبية.','Entrance locations are approximate.'):'',labOptions.has(list[0].value)?L('المسار بين المناطق، ومواقع أبواب المختبرات غير مؤكّدة.','Lab doors unverified. Route uses lab zones.'):lab?L('ينتهي المسار عند المنطقة فقط. موقع باب المختبر غير مؤكّد.','Zone only. Lab door unverified.'):''].filter(Boolean).join(' · ')
 $('previousStep').textContent=L('السابق','Previous')
 $('tripProgress').ariaLabel=L('خطوات المسار','Route steps')
 $('tripProgress').max=steps.length
 $('previewFrom').textContent=L('من ','From ')+list[0].selectedOptions[0].textContent
 $('startNavigation').textContent=L('ابدأ الملاحة','Start navigation')
 function show(animate=false){
  $('guide').classList.toggle('arrived',navigating&&stepIndex===steps.length-1)
  $('guide').classList.toggle('preview',!navigating)
  $('previewFrom').hidden=$('startNavigation').hidden=navigating
  for(const id of ['stepCount','tripProgress','instructionRow','previousStep','nextStep'])$(id).hidden=!navigating
  $('tripStats').textContent=displayDigits(tripEstimate(navigating?steps[stepIndex].at:0))
  if(!navigating)return
  const step=steps[stepIndex],next=steps[stepIndex+1]
  $('stepCount').textContent=displayDigits((stepIndex+1)+' / '+steps.length)
  $('tripProgress').value=stepIndex+1
  $('turnIcon').textContent=step.icon
  $('cue').textContent=displayDigits(step.text)
  const upcoming=next===steps.at(-1)?L('الوصول إلى ','Arrive at ')+target:next?.text
  $('nextCue').textContent=upcoming?displayDigits(L('بعدها · ','Next · ')+upcoming):''
  $('previousStep').disabled=!stepIndex
  $('previousStep').hidden=steps.length===1
  $('nextStep').textContent=next?L('التالي','Next'):L('إنهاء الرحلة','End trip')
  const until=next?.at??step.at
  paintRoute(nodes,step.at,until)
  if(animate)centerStep.hidden=true
  followStep(nodes,step.at,until,animate)
 }
 applyProgress=fix=>{
  if(!navigating||steps.length<2||!Number.isFinite(fix.remaining))return
  // Do not announce a turn on the approach or arrival on a single near fix.
  const index=fix.arrived?steps.length-1:steps.findLastIndex((step,i)=>
   i===0||(i<steps.length-1&&remaining[step.at]>=fix.remaining+1.5))
  if(index!==stepIndex){
   stepIndex=index
   navigationPulse(index===steps.length-1)
   cancelAnimationFrame(stepFrame)
   trackingStep=false
   show()
  }
  if(!fix.arrived)$('tripStats').textContent=displayDigits(tripEstimate(0,Math.max(1,fix.remaining)))
 }
 centerStep.onclick=()=>{
  pauseCenter()
  show(true)
 }
 $('startNavigation').onclick=()=>{
  navigating=true
  if($('panel').classList.contains('open'))setSheet('medium')
  show(true)
  draw()
  $('panel').scrollTop=0
  $('nextStep').focus({preventScroll:true})
 }
 function changeStep(delta){
  liveCore?.takeControl()
  stepIndex+=delta
  show(true)
  navigationPulse(stepIndex===steps.length-1)
 }
 $('previousStep').onclick=()=>{if(stepIndex)changeStep(-1)}
 $('nextStep').onclick=()=>{
  if(stepIndex<steps.length-1)return changeStep(1)
  $('clear').click()
 }
 if(!navigating)paintRoute(nodes)
 show()
 if(changed)$('panel').scrollTop=0
}
function render(){
 Array.from($('labs').children).forEach((btn,i)=>btn.ariaPressed=String(lab===labNumbers[i]))
 const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(lab))
 const startLab=labOptions.get(list[0].value)
 const a=find(startLab?labZone(startLab):list[0].value),b=find(zone||list[1].value)
 const shortest=a?.node&&b?.node?routesFrom(graph,a.node)(b.node):null
 let route=shortest
 if(liveCore){
  try{route=liveCore.select(shortest?list.map(s=>s.value).join(':'):'',shortest)}
  catch{liveCore=null;resetProgress();console.warn('Core unavailable. Using shortest route.')}
 }
 if(route?.origin)planPoints.liveStart=route.origin
 else delete planPoints.liveStart
 updatePanel(a,b,route,zone)
 updatePlaceActions()
 $('drawing').innerHTML=floorPlan(a,b,route,lab,zone,startLab)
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
let zoom=1,cx=522.5,cy=264.5,rotation=0
const updateCompass=mapCompass(stopZoom,a=>{rotation=a;view(zoom)},id=>zoomFrame=id)
function view(z){
 updateCompass(rotation)
 zoom=Math.max(.65,Math.min(6,z))
 const w=1045/zoom,h=529/zoom
 // Pan in map coordinates even when the screen axes have turned.
 cx=Math.max(85,Math.min(955,cx))
 cy=Math.max(68,Math.min(460,cy))
 $('mapPlane').setAttribute('transform','rotate('+rotation*180/Math.PI+' '+cx+' '+cy+')')
 svg.setAttribute('viewBox',[cx-w/2,cy-h/2,w,h].join(' '))
 svg.dispatchEvent(new Event('viewchange'))
}
const phoneMap=matchMedia('(max-width:720px) and (orientation:portrait)')
function overview(animate=false){
 const z=phoneMap.matches?1.12:1
 const center=phoneMap.matches?[502,264.5]:[522.5,264.5]
 if(animate&&phoneMap.matches)easeZoom(z,null,center)
 else{rotation=0;[cx,cy]=center;view(z)}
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
 if(!phoneMap.matches){overview();fitRoute();return}
 const after=svg.getBoundingClientRect()
 compensateSheet(before,after)
 if($('routeLine'))return fitRoute(true)
 const pin=svg.querySelector('.pin[aria-pressed=true] > rect')
 if(!pin)return overview(true)
 const b=pin.getBBox()
 const unit=Math.min(after.width/1045,after.height/529)
 // Frame the selection with the entrance labels inside the unobstructed map.
 const doors=[...svg.querySelectorAll('.pin[data-code] text')]
  .filter(el=>find(el.parentElement.dataset.code)?.type==='door')
 const xs=doors.map(el=>el.x.baseVal[0].value)
 const ys=doors.map(el=>el.y.baseVal[0].value-5)
 const left=Math.min(b.x,...xs),right=Math.max(b.x+b.width,...xs)
 const top=Math.min(b.y,...ys),bottom=Math.max(b.y+b.height,...ys)
 if(!unit)return overview(true)
 const target=Math.min(2.15,(after.width-32)/unit/(right-left),(after.height-36)/unit/(bottom-top))
 easeZoom(target,null,[(left+right)/2,(top+bottom)/2])
}
let zoomFrame,zoomGoal,panelShift
function stopZoom(){
 trackingStep=false
 panelShift?.cancel()
 cancelAnimationFrame(zoomFrame)
 zoomGoal=undefined
}
function easeZoom(target,anchor,center,anchorDuration=160){
 if(center)cancelAnimationFrame(zoomFrame)
 else {stopZoom();if(!anchor&&navigating)manualMapMove()}
 const x0=cx,y0=cy,angle0=Math.atan2(Math.sin(rotation),Math.cos(rotation))
 const initial=zoom,start=performance.now()
 const goal=zoomGoal=Math.max(.65,Math.min(6,target))
 const duration=center?360:anchor?anchorDuration:300
 function tick(now){
  const t=motion.matches?1:Math.min(1,Math.max(0,(now-start)/duration))
  const z=t===1?goal:goal+(initial-goal)*(1-t)**3
  if(anchor)transformMap(anchor,anchor,z/zoom,0)
  else{
   if(center){
    const progress=1-(1-t)**3
    rotation=angle0*(1-progress)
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
$('fit').onclick=()=>{manualMapMove();stopZoom();if(phoneMap.matches)overview(true);else easeZoom(1,null,[522.5,264.5])}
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
function manualMapMove(){
 if(navigating)$('stepCenter').hidden=false
 pauseCenter()
}
function transformMap(from,to,ratio,angle){
 manualMapMove()
 const unit=Math.min(svg.clientWidth/1045,svg.clientHeight/529)
 if(!unit)return
 const z=Math.max(.65,Math.min(6,zoom*ratio))
 const a=rotateOffset(from.x,from.y,-rotation)
 rotation+=angle
 const b=rotateOffset(to.x,to.y,-rotation)
 cx+=(a.x/zoom-b.x/z)/unit
 cy+=(a.y/zoom-b.y/z)/unit
 view(z)
}
mapGestures($('map'),{
 stop:stopZoom,move:transformMap,pick:activate,
 wheel:(anchor,factor,duration)=>easeZoom((zoomGoal??zoom)*factor,anchor,null,duration)
})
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
// Keep the full polyline for fitting the map, even when rendering individual legs.
function paintRoute(nodes,at=null,until=null){
 const line=$('routeLine')
 if(!line)return
 const legs=$('routeLegs')
 legs.replaceChildren()
 line.classList.toggle('segmented',at!==null)
 function leg(id,from,to){
  if(to<=from)return
  const part=document.createElementNS(line.namespaceURI,'polyline')
  part.id=id
  part.setAttribute('points',nodes.slice(from,to+1).map(k=>planPoints[k].join(',')).join(' '))
  legs.append(part)
 }
 if(at!==null){
  leg('pastLeg',0,at)
  leg('futureLeg',until,nodes.length-1)
  leg('activeLeg',at,until)
 }
 updateDetail()
}
function directionMarks(scale){
 const overlay=$('routeOverlay')
 if(!overlay||!scale)return
 const arrows=[]
 for(const part of overlay.querySelectorAll('polyline:not(.segmented):not(#pastLeg)')){
  const points=part.points
  // Combine straight stretches so tiny graph edges don't crowd the map.
  for(let i=0;i<points.length-1;){
   const a=points[i],b=points[++i]
   const angle=Math.atan2(b.y-a.y,b.x-a.x)
   while(i+1<points.length&&Math.atan2(points[i+1].y-points[i].y,points[i+1].x-points[i].x)===angle)i++
   const dx=points[i].x-a.x,dy=points[i].y-a.y
   const length=Math.hypot(dx,dy)*scale
   if(length<28)continue
   const count=Math.ceil(length/78)
   for(let j=0;j<count;j++){
    const f=(j+.5)/count
    arrows.push('<g transform="translate('+(a.x+dx*f)+' '+(a.y+dy*f)+') rotate('+angle*180/Math.PI+')"><path class="routeSymbol" d="M-4 -4 4 0 -4 4 -2 0Z"/></g>')
   }
  }
 }
 const layer=$('routeArrows')
 const markup=arrows.join('')
 if(layer.lastMarks!==markup){layer.innerHTML=markup;layer.lastMarks=markup}
}
function updateDetail(){
 const unit=Math.min(svg.clientWidth/1045,svg.clientHeight/529)
 const scale=unit*zoom
 mapDetail($('map'),zoom,unit)
 svg.classList.toggle('compact',scale<.72)
 if(scale>0)svg.style.setProperty('--symbol-scale',1/scale)
 directionMarks(scale)
}
new ResizeObserver(updateDetail).observe(svg)
svg.addEventListener('viewchange',updateDetail)
bindUI()
render()
if(phoneMap.matches)overview()
phoneMap.addEventListener('change',()=>{if($('panel').hidden){stopZoom();overview()}})

function tripCheckpoint(){
 if(!navigating||$('guide').hidden||$('guide').classList.contains('arrived')||planPoints.liveStart)return null
 return {from:list[0].value,to:list[1].value,index:stepIndex,total:$('tripProgress').max}
}
function resumeTrip({from,to,index,total},arabic){
 if(!Number.isInteger(index)||index<0||index>=total-1)return false
 if(!list.every((field,i)=>Array.from(field.options).some(o=>o.value&&o.value===[from,to][i])))return false
 ar=arabic
 labels()
 list[0].value=from
 list[1].value=to
 syncLab()
 render()
 refreshPosition()
 offlineLabel()
 if($('guide').hidden||$('tripProgress').max!==total)return false
 stepIndex=index
 navigating=true
 render()
 $('stepCenter').click()
 return true
}
