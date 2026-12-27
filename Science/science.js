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
const find=code=>pins.find(p=>p.code===code)
const list=[$('start'),$('end')]
for(const select of list){
 select.add(new Option('اختر نقطة',''))
 for(const p of pins)select.add(new Option(p.name+' · '+p.code,p.code))
 select.onchange=()=>{if(select===list[0])clearScanOrigin();syncLab();render();frameSelection()}
}
let lab=null
const labGroups={Q1:[17,19,23],Q2:[24,26,27]}
const labNumbers=Object.values(labGroups).flat()
const labOptions=new Map(labNumbers.map(number=>['lab'+number,number]))
function syncLab(){
 closeSearch()
 if($('panel').dataset.size==='mini')setSheet('medium')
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
 e.preventDefault();closeSearch()
 const input=$('query').value.trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
 const match=input.match(/^(?:lab|مختبر)?[ -]*([0-9]+)$/i)
 if(match&&labNumbers.includes(Number(match[1])))selectLab(Number(match[1]))
 else{
  list[1].value='';lab=null;render()
  $('lookupError').textContent=L('المختبر غير مسجّل.','Lab not found.')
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
function choose(code){
 if(!list[0].value||list[1].value||(lab&&find(code).type==='door'))clearScanOrigin()
 if(lab&&find(code).type==='door')list[0].value=code
 else if(!list[0].value||list[1].value){list[0].value=code;list[1].value=''}
 else list[1].value=code
 syncLab()
 render();frameSelection()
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
  const landmark=pin?nameOf(pin)+' ('+pin.code+')':''
  if(Math.abs(Math.atan2(cross,dot))>Math.PI/3){
   const turn=cross>0?L('انعطف يمينًا','Turn right'):L('انعطف يسارًا','Turn left')
   steps.push(turn+(landmark?L(' قرب ',' near ')+landmark:crossings?L(' عند التقاطع رقم ',' at junction ')+crossings:L(' عند المنعطف',' at the bend')))
   crossings=0
  }else if(landmark)steps.push(L('مرّ بجانب ','Pass ')+landmark)
 }
 return steps
}
function render(){
 Array.from($('labs').children).forEach((btn,i)=>btn.ariaPressed=String(lab===labNumbers[i]))
 const zone=Object.keys(labGroups).find(k=>labGroups[k].includes(lab))
 const a=find(list[0].value),b=find(zone||list[1].value)
 const route=a?.node&&b?.node?routesFrom(graph,a.node)(b.node):null
 updatePanel(a,b,route,zone)
 $('drawing').innerHTML=floorPlan(a,b,route,lab,zone)
}
$('clear').onclick=()=>{stopZoom();manualOpen=false;resetFix();clearScanOrigin();list.forEach(s=>s.value='');syncLab();view(1);render()}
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
function frameSelection(){
 stopZoom()
 if(!followPosition()){view(1);fitRoute()}
}
let zoomFrame,zoomGoal
function stopZoom(){
 cancelAnimationFrame(zoomFrame)
 zoomGoal=undefined
}
function easeZoom(target,anchor){
 stopZoom()
 const initial=zoom,start=performance.now()
 const goal=zoomGoal=Math.max(1,Math.min(5,target))
 const duration=anchor?160:300
 function tick(now){
  const t=motion.matches?1:Math.min(1,Math.max(0,(now-start)/duration))
  const z=t===1?goal:goal+(initial-goal)*(1-t)**3
  if(anchor)scaleAt(z,anchor)
  else{
   if(following&&displayPoint)[cx,cy]=displayPoint
   view(z)
  }
  if(t<1)zoomFrame=requestAnimationFrame(tick)
  else zoomGoal=undefined
 }
 tick(start)
}
$('minus').onclick=()=>easeZoom((zoomGoal??zoom)/1.4)
$('plus').onclick=()=>easeZoom((zoomGoal??zoom)*1.4)
$('fit').onclick=()=>{pauseCenter();easeZoom(1)}
function fitRoute(){
 if(svg.clientWidth>680)return
 const line=$('routeLine')
 if(!line)return
 const bounds=[line,...svg.querySelectorAll('.pin[aria-pressed=true]')].map(el=>el.getBBox())
 const left=Math.min(...bounds.map(b=>b.x)),right=Math.max(...bounds.map(b=>b.x+b.width))
 const top=Math.min(...bounds.map(b=>b.y)),bottom=Math.max(...bounds.map(b=>b.y+b.height))
 cx=(left+right)/2;cy=(top+bottom)/2
 const unit=Math.min(svg.clientWidth/1045,svg.clientHeight/529)
 view(Math.min(2.35,svg.clientWidth/unit/(right-left+65),svg.clientHeight/unit/(bottom-top+65)))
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
svg.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('.pin')){e.preventDefault();activate(e.target.dataset)}}
function updateDetail(){
 const scale=Math.min(svg.clientWidth/1045,svg.clientHeight/529)*zoom
 svg.classList.toggle('compact',scale<.72)
}
new ResizeObserver(updateDetail).observe(svg)
svg.addEventListener('viewchange',updateDetail)
bindUI()
render()
if(svg.clientWidth<=720){cx=500;view(1.07)}
