const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{for(const width of [390,1280]){
 const p=await b.newPage({viewport:{width,height:920},hasTouch:true})
 p.setDefaultTimeout(3500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.addInitScript(()=>{
 Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,no){window.mockFix=ok;window.deny=no}}})
 Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{throw Error('denied')}}})
 })
 await p.goto(require('url').pathToFileURL(require('path').join(__dirname,'index.html')).href)
 const click=id=>p.click('#'+id)
 assert.equal(await p.evaluate(()=>typeof window.mockFix),'undefined')
 await p.fill('#query','Lab 17');await p.press('#query','Enter')
 await click('locate')
 const locate=(x,y,accuracy=3)=>p.evaluate(([x,y,accuracy])=>{
 const m=reference
 mockFix({coords:{latitude:m.lat+(m.y-y)*m.metresPerPixel/111320,longitude:m.lon+(x-m.x)*m.metresPerPixel/(111320*Math.cos(m.lat*Math.PI/180)),accuracy}})
 },[x,y,accuracy])
 await locate(528,155)
 assert.equal(await p.inputValue('#start'),'')
 assert.equal(await p.locator('#dot circle').count(),2)
 await click('useDoor')
 assert.equal(await p.inputValue('#start'),'N2')
 assert.equal(await p.inputValue('#end'),'lab17')
 await click('locate');await locate(145,280)
 assert.ok(!await p.isVisible('#useDoor'))
 await click('locate');await locate(528,155,90)
 assert.ok(!await p.isVisible('#useDoor'))
 await click('locate');await p.evaluate(()=>deny())
 assert.equal(await p.inputValue('#start'),'N2')
 await click('locate');await p.selectOption('#start','W');await locate(528,155)
 assert.equal(await p.locator('#dot circle').count(),0)
 await click('scan')
 for(const code of ['LAB 17','LAB 19','LAB 23','LAB 24','LAB 26','LAB 27']){
 await p.selectOption('#example',code);await click('trySign')
 await p.waitForSelector('#accept')
 assert.ok((await p.innerText('#feedback')).includes(code))
 assert.equal(await p.inputValue('#start'),'W')
 }
 await click('accept')
 assert.equal(await p.inputValue('#start'),'Q2')
 assert.ok((await p.getAttribute('#routeLine','points')).endsWith('623,284'))
 assert.deepEqual(errors,[])
 console.log(width,'passed')
 }}finally{await b.close()}
})()
