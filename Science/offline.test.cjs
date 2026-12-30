const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
async function run(){
 let revision='test'
 const server=http.createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Meridian\//,'')||'index.html'
  if(!/^[a-zA-Z0-9_-][a-zA-Z0-9_./-]*$/.test(file)||file.includes('..')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
  res.setHeader('Content-Type',({'.webmanifest':'application/manifest+json','.png':'image/png','.js':'application/javascript','.html':'text/html','.css':'text/css','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream')
  if(revision==='broken'&&file==='Science/ui.js'){res.writeHead(503).end();return}
  let data=fs.readFileSync(file)
  if(file==='sw.js')data=data.toString().split('---').at(-1).replace('{{ site.github.build_revision }}',revision)
  res.end(data)
 })
 const ctx=await chromium.launchPersistentContext('',{channel:'msedge',viewport:{width:390,height:844},hasTouch:true})
 try{
  if(!process.env.SCIENCE_URL)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base=process.env.SCIENCE_URL||'http://127.0.0.1:'+server.address().port+'/Meridian/'

  const first=await ctx.newPage()
  first.setDefaultTimeout(12000)
  await first.goto(base+'?place=lab17')
  await first.waitForFunction(()=>offlineReady,null,{timeout:20000})
  console.log('Cached files:',await first.evaluate(async()=>{
   const key=(await caches.keys()).find(n=>n.startsWith('meridian-science-'))
   return (await (await caches.open(key)).keys()).length
  }))
  const cdp=await ctx.newCDPSession(first)
  const {errors:manifestErrors,data}=await cdp.send('Page.getAppManifest')
  assert.ok(data)
  assert.deepEqual(manifestErrors.filter(e=>e.critical),[])
  assert.equal(JSON.parse(data).display,'standalone')
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,[])
  await first.tap('#savePlace')
  assert.equal(await first.getAttribute('#savePlace','aria-pressed'),'true')
  await first.goto(base)
  await first.waitForFunction(()=>offlineReady)
  await first.tap('#layers')
  await first.evaluate(()=>{
   const event=new Event('beforeinstallprompt',{cancelable:true})
   event.prompt=async()=>{window.promptOpened=true}
   window.dispatchEvent(event)
  })
  await first.tap('#installApp')
  assert.ok(await first.evaluate(()=>window.promptOpened))
  if(!process.env.SCIENCE_URL){
   revision='broken'
   await first.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready
    const failed=new Promise(resolve=>reg.addEventListener('updatefound',()=>{
     const worker=reg.installing
     worker.addEventListener('statechange',()=>{if(worker.state==='redundant')resolve()})
    },{once:true}))
    await reg.update()
    await failed
   })
   assert.ok(await first.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready
    const cache=await caches.open('meridian-science-test')
    return !reg.waiting && reg.active.state==='activated' && !!await cache.match(new URL('Science/ui.js',location.href))
   }))
   console.log('Incomplete update rejected, previous map retained')
   revision='second'
   await first.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
   await first.waitForFunction(()=>updatePending,null,{timeout:8000})
   assert.ok(await first.isVisible('#updateState'))
   assert.ok(await first.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting))
  }
  await first.close()
  await ctx.setOffline(true)
  const p=await ctx.newPage()
  p.setDefaultTimeout(7000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const response=await p.goto(base+'?place=lab17')
  assert.ok(response.fromServiceWorker())
  assert.ok(await p.evaluate(()=>!!liveCore))
  await p.waitForSelector('#fromHere')
  if(!process.env.SCIENCE_URL)await p.waitForFunction(async()=> (await caches.keys()).includes('meridian-science-second')&&!(await caches.keys()).includes('meridian-science-test'))
  assert.equal(await p.inputValue('#end'),'lab17')
  assert.equal(await p.getAttribute('#savePlace','aria-pressed'),'true')
  await p.tap('#savePlace')
  assert.equal(await p.getAttribute('#savePlace','aria-pressed'),'false')
  await p.tap('#savePlace')
  await p.reload()
  await p.waitForSelector('#fromHere')
  assert.equal(await p.getAttribute('#savePlace','aria-pressed'),'true')
  await p.goto(base)
  await p.tap('#layers')
  await p.tap('#privacyOpen')
  await p.waitForSelector('#privacy[open]')
  await p.tap('#privacyClose')
  await p.tap('#layers')
  await p.waitForFunction(()=>document.querySelector('#offlineState').textContent.includes('Saved map'))
  await p.tap('#layers')
  await p.fill('#query','Lab 27')
  await p.press('#query','Enter')
  await p.waitForFunction(()=>zoomGoal===undefined)
  await p.tap('[data-code="N2"] text')
  await p.tap('#startNavigation')
  await p.tap('#nextStep')
  assert.match(await p.innerText('#stepCount'),/^2 /)
  assert.ok(await p.isVisible('#routeLine'))
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#panel')).backdropFilter),'blur(14px)')
  await ctx.setOffline(false)
  await p.waitForFunction(()=>navigator.onLine)
  assert.deepEqual(errors,[])
  console.log('Offline cold open, shared URL, reload, favorites, search, directions, glass and reconnect passed')
 }finally{await ctx.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
