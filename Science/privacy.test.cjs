const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const width of [375,1280]){
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(5500)
   await p.addInitScript(()=>{
    window.requests=0
    Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok){window.requests++;window.fake=ok;return 42},clearWatch(id){window.stopped=id}}})
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){window.requests++;throw Error('denied')}}})
    Object.defineProperty(navigator,'permissions',{value:{async query({name}){
     if(name==='camera')throw Error('unsupported')
     return Object.assign(new EventTarget(),{state:'denied'})
    }}})
   })
   await p.goto(process.env.SCIENCE_URL||require('url').pathToFileURL(require('path').join(__dirname,'../index.html')).href)
   const tap=id=>p.tap('#'+id)
   const open=async()=>{await tap('layers');await tap('privacyOpen');await p.waitForSelector('#privacy[open]')}
   const search=async term=>{await p.fill('#query',term);await p.press('#query','Enter')}
   if(width===375){
    await tap('lang')
    await p.waitForFunction(()=>document.documentElement.lang==='ar')
   }
   await search('Lab 17')
   await tap('savePlace')
   await p.waitForFunction(()=>zoomGoal===undefined)
   await p.tap('[data-code="N2"] text')
   await p.waitForFunction(()=>document.getElementById('start').value==='N2')
   assert.equal(await p.inputValue('#start'),'N2')
   await open()
   await p.waitForTimeout(300)
   assert.equal(await p.evaluate(()=>window.requests),0)
   assert.match(await p.innerText('#geoState'),/Blocked|محظور/)
   assert.match(await p.innerText('#camState'),/browser|المتصفح/)
   assert.ok(await p.evaluate(()=>privacy.scrollWidth<=privacy.clientWidth))
   if(width===375)await p.screenshot({path:process.env.TEMP+'/mer-privacy.png'})
   await tap('rememberSearch')
   p.once('dialog',d=>d.dismiss())
   await tap('erase-recent')
   assert.ok(await p.isEnabled('#erase-recent'))
   p.once('dialog',d=>d.accept())
   await tap('erase-recent')
   assert.ok(await p.isDisabled('#erase-recent'))
   assert.ok(await p.isEnabled('#erase-favorites'))
   await tap('privacyClose')
   await search('Lab 27')
   assert.equal(await p.inputValue('#end'),'lab27')
   assert.ok(!await p.isVisible('#menu'))
   await tap('locate')
   await p.evaluate(()=>{
    const coords={latitude:reference.lat,longitude:reference.lon,accuracy:4}
    window.fake({coords,timestamp:Date.now()-1000})
    window.fake({coords,timestamp:Date.now()})
   })
   assert.equal(await p.locator('#userPoint').count(),1)
   await open()
   await tap('stopGeo')
   assert.equal(await p.evaluate(()=>window.stopped),42)
   assert.equal(await p.locator('#userPoint').count(),0)
   assert.equal(await p.inputValue('#end'),'lab27')
   assert.ok(await p.isVisible('#routeLine'))
   await tap('privacyClose')
   await tap('layers');await tap('surveyOpen')
   await p.locator('#survey details summary').click()
   await p.fill('#surveyNotes','test note')
   await tap('surveyClose')
   await p.reload()
   await open()
   assert.ok(!await p.isChecked('#rememberSearch'))
   assert.ok(await p.isDisabled('#erase-recent'))
   for(const id of ['survey','favorites']){
    assert.ok(await p.isEnabled('#erase-'+id))
    p.once('dialog',d=>d.accept())
    await tap('erase-'+id)
    assert.ok(await p.isDisabled('#erase-'+id))
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('meridian.science.survey.1')),null)
   assert.equal(await p.evaluate(()=>localStorage.getItem('meridian.science.favorites')),null)
   assert.deepEqual(errors,[])
   await p.close()
   console.log(width,'privacy passed')
  }
 }finally{await browser.close()}
})()
