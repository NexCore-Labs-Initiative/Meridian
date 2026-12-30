const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.SCIENCE_URL||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href
async function run(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.watches=0
   Object.defineProperty(navigator,'geolocation',{value:{
    watchPosition(ok,fail){window.fix=ok;window.fail=fail;return ++watches},
    clearWatch(id){window.stopped=id}
   }})
  })
  await p.goto(url)
  const stats=await p.evaluate(()=>{
   if(!liveCore)throw Error('No browser core')
   const core=MeridianLive.connect(graph,reference,planPoints)
   let tested=0,changed=0
   for(const a of pins.filter(p=>p.type==='door')){
    const to=routesFrom(graph,a.node)
    for(const b of pins.filter(p=>p.type!=='door')){
     const shortest=to(b.node)
     const route=core.select(a.code+':'+b.code,shortest)
     const distance=route.links.reduce((n,e)=>n+e.cost,0)*reference.metresPerPixel
     const min=shortest.cost*reference.metresPerPixel
     if(route.nodes[0]!==a.node||route.nodes.at(-1)!==b.node||!route.links.every(e=>e.open)||
       distance>min+Math.min(10,min*.1)+1e-6)throw Error('Invalid route '+a.code+' '+b.code)
     if(route.nodes.join()!==shortest.nodes.join())changed++
     tested++
    }
   }
   return {tested,changed}
  })
  assert.equal(stats.tested,209)
  console.log('Browser plans',stats)
  const trip=(from='N2',to='lab17')=>p.evaluate(([from,to])=>{
   $('clear').click()
   if($('endPrompt').open)$('confirmEnd').click()
   $('start').value=from
   $('end').value=to
   $('end').onchange()
   $('startNavigation').click()
  },[from,to])
  await trip('S1','N1')
  await p.tap('#nextStep')
  assert.match(await p.innerText('#cue'),/College Administration on your left/)
  await p.tap('#nextStep')
  assert.match(await p.innerText('#cue'),/long-necked dinosaur on your left/)
  await p.tap('#lang')
  assert.match(await p.innerText('#cue'),/على يسارك/)
  await p.tap('#lang')
  assert.equal(await p.evaluate(()=>watches),0)
  const cue=await p.innerText('#cue')
  await p.tap('#clear')
  assert.ok(await p.isVisible('#endPrompt'))
  await p.tap('#continueTrip')
  assert.equal(await p.isVisible('#endPrompt'),false)
  assert.equal(await p.innerText('#cue'),cue)
  await p.tap('#clear')
  await p.tap('#confirmEnd')
  assert.equal(await p.isVisible('#endPrompt'),false)
  assert.equal(await p.evaluate(()=>navigating),false)
  await trip()
  await p.tap('#locate')
  const saved=await p.evaluate(()=>JSON.stringify(localStorage))
  const emit=(x,y,accuracy=1)=>p.evaluate(([x,y,accuracy])=>{
   window.clock=(window.clock||Date.now())+2000
   Date.now=()=>window.clock
   const {x:u,y:v,metresPerPixel:s}=reference
   fix(aligned.toFix({timestamp:clock,accuracy,x:(x-u)*s,y:(v-y)*s}))
  },[x,y,accuracy])
  const step=()=>p.innerText('#stepCount')
  await emit(400,292,7)
  await emit(537,291)
  assert.equal(await p.locator('#userPoint').count(),0)
  await emit(537,291)
  assert.equal(await p.evaluate(()=>last.point[1]),312)
  await emit(553,288)
  assert.equal(await step(),'2 / 3')
  await emit(570,287)
  await emit(587,286)
  await emit(605,285)
  await emit(622,284)
  assert.equal(await step(),'2 / 3')
  await emit(622,284)
  await emit(622,284)
  assert.equal(await step(),'3 / 3')
  await trip()
  await p.tap('#locate')
  const line=()=>p.getAttribute('#routeLine','points')
  const original=await line()
  for(let i=0;i<5;i++)await emit(490,252,12)
  assert.equal(await line(),original)
  for(let i=0;i<2;i++)await emit(490,252)
  assert.equal(await line(),original)
  await emit(490,252)
  assert.notEqual(await line(),original)
  assert.match(await line(),/623,312$/)
  assert.match(await p.innerText('#cue'),/Rerouted/)
  assert.equal(await p.inputValue('#start'),'N2')
  assert.equal(await p.inputValue('#end'),'lab17')
  await p.evaluate(()=>fail({code:1}))
  assert.equal(await line(),original)
  assert.ok(await p.evaluate(()=>!last&&!planPoints.liveStart&&stopped===watches))
  await emit(490,252)
  assert.equal(await p.locator('#userPoint').count(),0)
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),saved)
  await trip()
  await p.tap('#locate')
  await p.tap('#nextStep')
  for(let i=0;i<5;i++)await emit(490,252)
  assert.equal(await line(),original)
  assert.equal(await step(),'2 / 3')
  await p.evaluate(()=>{window.MeridianLive=undefined;liveCore=null})
  await trip()
  assert.equal(await line(),original)
  assert.deepEqual(errors,[])
  console.log('Landmarks, manual mode, snap, progress, arrival, reroute, revocation and fallback passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
