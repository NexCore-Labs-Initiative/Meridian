const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../docs/phase04/MAB-02/index.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(file)
 const click=k=>p.click('#'+k)
 const read=k=>p.innerText('#'+k)
 const codes=await p.evaluate(async()=>{
   let results=[]
   for(const code of [...SignReader.codes,'A-109','A-304','A-000','LAB-202']){
     const c=document.createElement('canvas')
     c.width=840;c.height=240
     const ctx=c.getContext('2d')
     ctx.fillStyle='#ccc';ctx.fillRect(0,0,840,240)
     ctx.translate(420,120);ctx.rotate(.045)
     ctx.filter='blur(1px)'
     ctx.drawImage(await SignReader.plate(code),-350,-100,700,200)
     results.push([code,await SignReader.read(c)])
   }
   return results
 })
 console.log(codes)
 for(const [i,[code,result]] of codes.entries())assert.equal(result,i<14?code:null)
 assert.equal(await p.isVisible('#panel'),false)
 await click('scan');await p.selectOption('#example','A-201');await click('trySign');await click('accept')
 assert.deepEqual(await p.evaluate(()=>[state.here,f,n,state.path]),['A-201',1,null,null])
 assert.equal(await p.isVisible('#panel'),false)
 await p.reload()
 await p.fill('#q','A204');await p.press('#q','Enter')
 await click('lang');await click('sheet');await p.check('#lift');await click('sheet')
 await click('scan');await click('trySign')
 await p.waitForSelector('#accept')
 assert.match(await read('feedback'),/الأرضي/)
 assert.equal(await p.evaluate(()=>state.here),null)
 await click('exitScan')
 await p.evaluate(()=>{
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
     const c=document.createElement('canvas');c.width=1280;c.height=720
     const ctx=c.getContext('2d')
     const plate=await SignReader.plate('LAB-101')
     ctx.fillStyle='#eee';ctx.fillRect(0,0,c.width,c.height)
     ctx.drawImage(plate,80,200,1120,320)
     window.fake=c.captureStream(15)
     return fake
   }}})
 })
 await click('scan');await click('camera');await click('capture')
 await p.waitForSelector('#accept')
 assert.match(await read('feedback'),/LAB-101/)
 assert.equal(await p.evaluate(()=>fake.getTracks()[0].readyState),'ended')
 await click('accept')
 assert.deepEqual(await p.evaluate(()=>[state.here,f,state.path.nodes.at(-1),state.path.links.some(e=>e.kind==='lift')]),['LAB-101',0,'A-204',true])
 await click('scan')
 const png=await p.evaluate(async()=> (await SignReader.plate('A-201')).toDataURL().split(',')[1])
 await p.setInputFiles('#photo',{name:'unrelated.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
 await p.waitForSelector('#accept')
 assert.match(await read('feedback'),/الطابق الأول/)
 await click('accept')
 assert.deepEqual(await p.evaluate(()=>[state.here,f,state.path.nodes.at(-1)]),['A-201',1,'A-204'])
 await p.evaluate(()=>navigator.mediaDevices.getUserMedia=async()=>{throw new Error('denied')})
 await click('scan');await click('camera')
 assert.match(await read('feedback'),/HTTPS/)
 await click('exitScan')
 assert.equal(await p.evaluate(()=>state.here),'A-201')
 assert.deepEqual(errors,[])
 console.log('MAB sign recognition, video stream, photo, confirmation, privacy and routing passed')
 }finally{await b.close()}
})()
