const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const context=vm.createContext({window:{addEventListener(){}},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},cancelAnimationFrame(){}})
for(const file of ['map-gestures','controls']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/'+file+'.js'),'utf8'),context)
}
const handlers={}
const map={
 clientWidth:880,clientHeight:630,firstElementChild:{style:{}},
 getBoundingClientRect:()=>({left:0,top:0,width:880,height:630}),
 setPointerCapture(){},classList:{add(){},remove(){}},
 addEventListener:(name,handler)=>handlers[name]=handler
}
let picks=0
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
assert.equal(picks,1)
console.log('Pinch, twist, pan, Shift rotation and tap passed')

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
