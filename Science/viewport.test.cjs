const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.SCIENCE_URL||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href
async function run(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const [width,height] of [[320,640],[375,812],[390,920],[430,932]])for(const lang of ['en','ar']){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
   p.setDefaultTimeout(8000)
   await p.goto(url)
   if(await p.getAttribute('html','lang')!==lang)await p.tap('#lang')
   await p.waitForFunction(l=>document.documentElement.lang===l,lang)
   await p.fill('#query','Lab 17')
   await p.press('#query','Enter')
   await p.waitForSelector('#fromHere')
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForFunction(()=>zoomGoal===undefined)
   const point=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const r=rect('[data-code="N2"] text'),x=r.x+r.width/2,y=r.y+r.height/2
    return {x,y,clear:r.top>=rect('header').bottom && r.bottom<=rect('#panel').top,
     hit:document.elementFromPoint(x,y)?.closest('[data-code]')?.dataset.code}
   })
   assert.ok(point.clear,JSON.stringify({width,lang,point}))
   assert.equal(point.hit,'N2')
   await p.touchscreen.tap(point.x,point.y)
   await p.waitForSelector('#startNavigation')
   assert.equal(await p.inputValue('#start'),'N2')
   assert.equal(await p.inputValue('#end'),'lab17')
   await p.tap('#startNavigation')
   await p.waitForSelector('#nextStep')
   assert.ok(await p.isVisible('#routeLine'))
   console.log(width,height,lang,'N2 to Lab 17 passed')
   await p.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
