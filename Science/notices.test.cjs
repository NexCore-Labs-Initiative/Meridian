const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  await Promise.all([390,1360].map(async width=>{
   const mobile=width===390
   const p=await browser.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
   p.setDefaultTimeout(5500)
   await p.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:undefined})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{
     if(window.copied)throw Error('blocked')
     window.copied=url
    }}})
   })
   await p.goto(file)
   const hit=id=>mobile?p.tap(id):p.click(id)
   if(mobile)await hit('#lang')
   await p.selectOption('#end','lab17',{force:true})
   const toast=p.locator('#placeNotice')
   await hit('#savePlace')
   assert.match(await toast.innerText(),mobile?/أُضيفت/:/Saved/)
   assert.equal(await toast.evaluate(e=>e.getAnimations().length),mobile?0:1)
   await hit('#savePlace')
   assert.match(await toast.innerText(),mobile?/أُزيلت/:/Removed/)
   await hit('#sharePlace')
   assert.match(await toast.innerText(),mobile?/تم نسخ/:/copied/)
   await toast.waitFor({state:'hidden'})
   await hit('#sharePlace')
   await toast.waitFor({state:'visible'})
   assert.match(await toast.innerText(),mobile?/تعذّر/:/automatically/)
   await toast.waitFor({state:'hidden'})
   assert.equal(await p.inputValue('#placeLink'),await p.evaluate(()=>window.copied))
   assert.ok(await p.isVisible('#placeLink'))
   console.log(width,'notices passed')
  }))
 }finally{await browser.close()}
})()
