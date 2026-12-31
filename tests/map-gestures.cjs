const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const context=vm.createContext({window:{addEventListener(){}},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},cancelAnimationFrame(){}})
for(const file of ['../assets/map-gestures.js','gesture-fixture.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context)
}
const handlers={}
const map={
 clientWidth:880,clientHeight:630,firstElementChild:{style:{}},
 getBoundingClientRect:()=>({left:0,top:0,width:880,height:630}),
 setPointerCapture(){},classList:{add(){},remove(){},toggle(key,on){this[key]=on}},
 addEventListener:(name,handler)=>handlers[name]=handler
}
let pendingTap
context.setTimeout=fn=>{pendingTap=fn;return 1}
context.clearTimeout=()=>{pendingTap=null}
for(const [zoom,unit,contextOn,fineOn] of [[.65,1,false,false],[.85,1,true,false],[1,1,true,true],[1.12,.37,false,false],[1.4,.37,true,false],[2,.37,true,true]]){
 context.mapDetail(map,zoom,unit)
 assert.equal(map.classList['show-context'],contextOn)
 assert.equal(map.classList['show-fine'],fineOn)
}
let picks=0
const compass={querySelector:()=>({setAttribute(){}})}
context.document={createElement:()=>compass,querySelector:()=>({prepend(){}}),documentElement:{lang:'en'},addEventListener(){}}
context.performance={now:()=>0}
let tick
context.requestAnimationFrame=fn=>{tick=fn;return 1}
const controls=context.mapControls(map,()=>picks++)
function pointer(name,id,x,y,shiftKey=false){
 handlers['pointer'+name]({type:'pointer'+name,button:0,pointerId:id,clientX:440+x,clientY:315+y,shiftKey,
  target:{closest:()=>({dataset:{room:'3'}})}})
}
function verify(x,y,angle,scale){
 const values=map.firstElementChild.style.transform.match(/-?\d+\.?\d*(?:e[+-]?\d+)?/g).map(Number)
 const actual=[values[1],values[2],values[4],values[5]]
 ;[x,y,angle,scale].forEach((v,i)=>assert.ok(Math.abs(v-actual[i])<1e-6,actual.join(',')))
}
pointer('down',1,-40,0)
pointer('down',2,40,0)
pointer('move',1,20,-70)
pointer('move',2,20,90)
verify(20,10,Math.PI/2,2)
pointer('up',2,20,90)
pointer('move',1,40,-60)
verify(40,20,Math.PI/2,2)
pointer('up',1,40,-60)
pointer('down',1,0,0,true)
pointer('move',1,90,0,true)
pointer('up',1,90,0,true)
verify(-20,40,Math.PI,2)
assert.equal(picks,0)
pointer('down',1,0,0)
pointer('up',1,0,0)
assert.equal(picks,0)
pendingTap()
assert.equal(picks,1)
assert.equal(compass.hidden,false)
compass.onclick()
tick(170)
const mid=Math.PI/8
verify(20*Math.cos(mid)+40*Math.sin(mid),20*Math.sin(mid)-40*Math.cos(mid),mid,2)
assert.equal(compass.hidden,false)
tick(340)
verify(20,-40,0,2)
assert.equal(compass.hidden,true)
console.log('Pinch, twist, pan, Shift rotation and tap passed')

context.matchMedia=()=>({matches:true})
context.document.documentElement.lang='ar'
let result,frame
const update=context.mapCompass(()=>{},a=>{result=a;update(a)},id=>frame=id)
update(4*Math.PI)
assert.equal(compass.hidden,true)
update(-4.5*Math.PI)
assert.equal(compass.hidden,false)
assert.match(compass.ariaLabel,/اتجاه/)
compass.onclick()
assert.equal(Math.abs(result),0)
assert.equal(frame,0)
assert.equal(compass.hidden,true)
console.log('Compass reset, full turns, Arabic and reduced motion passed')

// The Science SVG stores a map-space centre instead of screen-space offsets.
const science=fs.readFileSync(path.join(__dirname,'../Science/science.js'),'utf8')
const viewCode=science.slice(science.indexOf('function manualMapMove('),science.indexOf("mapGestures($('map')"))
vm.runInContext('var zoom=1,cx=500,cy=250,rotation=0,svg={clientWidth:1045,clientHeight:529}; function pauseCenter(){} function view(z){zoom=z}'+viewCode,context)
context.navigating=false
const button={hidden:true}
context.$=id=>{assert.equal(id,'stepCenter');return button}
context.transformMap({x:50,y:0},{x:20,y:60},2,Math.PI/2)
assert.equal(context.cx,520)
assert.equal(context.cy,260)
assert.equal(button.hidden,true)
context.navigating=true
context.transformMap({x:0,y:0},{x:40,y:20},1,0)
assert.equal(context.cx,510)
assert.equal(context.cy,280)
assert.equal(button.hidden,false)
console.log('Science rotated anchor and pan passed')
