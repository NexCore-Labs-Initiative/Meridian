const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,no){window.fix=ok;window.fail=no;return 1},clearWatch(){}}})
  })
  const url=process.env.SCIENCE_URL||require('url').pathToFileURL(require('path').join(__dirname,'../index.html')).href
  await page.goto(url+'?survey=1')
  const click=id=>page.tap('#'+id)
  await page.waitForSelector('#survey')
  await page.screenshot({path:process.env.TEMP+'/meridian-91.png'})
  await page.clock.install()
  await click('measure')
  await page.evaluate(()=>fail({code:1}))
  assert.ok(await page.isDisabled('#keepFix'))
  for(const id of ['N1','N3','S1','S3','N2','S2']){
   await click('anchor'+id)
   await click('measure')
   await page.evaluate(id=>{
    const [x,y]=graph.points.get(id).xy,u=x-535,v=265-y
    const lon=reference.lon+(.3*u-.04*v)/(111320*Math.cos(reference.lat*Math.PI/180))
    const lat=reference.lat+(.04*u+.3*v+(id==='S2'?8:0))/111320
    for(let i=0;i<5;i++)fix({coords:{latitude:lat,longitude:lon,accuracy:i?4:30},timestamp:Date.now()+i})
   },id)
   await page.clock.fastForward(31000)
   await click('keepFix')
  }
  await page.reload()
  await page.waitForSelector('#survey')
  const download=page.waitForEvent('download')
  await click('exportSurvey')
  const data=JSON.parse(require('fs').readFileSync(await (await download).path(),'utf8'))
  assert.equal(data.records.N1.samples.length,4)
  assert.ok(Math.abs(data.estimate.metresPerPixel-Math.hypot(.3,.04))<.001)
  assert.ok(data.estimate.errorMetres.N2<.01)
  assert.ok(Math.abs(data.estimate.errorMetres.S2-8)<.01)
  await click('surveyClose');await click('layers');await click('surveyOpen')
  assert.deepEqual(errors,[])
  console.log('Calibration passed',data.estimate.errorMetres)
 }finally{await browser.close()}
})()