const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const mobile of [false,true]){
  // Exercise the real toolbar after the device compass handler has loaded.
   const name='index.html'
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:850},hasTouch:mobile,isMobile:mobile})
   await page.goto(file)
   const reset=page.locator('#mapCompassReset')
   assert.equal(await reset.count(),1)
   assert.equal(await reset.isVisible(),false)
   const box=await page.locator('#map').boundingBox()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await page.keyboard.down('Shift')
   await page.mouse.down()
   await page.mouse.move(box.x+box.width/2+70,box.y+box.height/2,{steps:5})
   await page.mouse.up()
   await page.keyboard.up('Shift')
   await reset.waitFor({state:'visible',timeout:2500})
   // Zoom around an off-centre point while the map is rotated.
   const x=Math.round(box.x+box.width/2+36),y=Math.round(box.y+box.height/2-20)
   const sample=()=>page.evaluate(({x,y})=>{
    const m=(document.querySelector('#mapPlane')||document.querySelector('#map svg')).getScreenCTM()
    const p=new DOMPoint(x,y).matrixTransform(m.inverse())
    return {x:p.x,y:p.y,scale:Math.hypot(m.a,m.b)}
   },{x,y})
   const before=await sample()
   if(mobile){
    await page.touchscreen.tap(x,y)
    await page.touchscreen.tap(x,y)
   }else await page.mouse.dblclick(x,y)
   await page.waitForFunction(scale=>{
    const m=(document.querySelector('#mapPlane')||document.querySelector('#map svg')).getScreenCTM()
    return Math.hypot(m.a,m.b)>scale*1.799
   },before.scale,{timeout:2200})
   const after=await sample()
   assert.ok(Math.hypot(after.x-before.x,after.y-before.y)*after.scale<2)
   assert.equal(await page.isVisible('#panel'),false)
   console.log(name,mobile?'double tap':'double click','zoom passed')
   if(mobile)await reset.tap()
   else await reset.click()
   await reset.waitFor({state:'hidden',timeout:2500})
   await page.waitForFunction(()=>{
    const plane=document.querySelector('#mapPlane')||document.querySelector('#map svg')
    const m=new DOMMatrix(getComputedStyle(plane).transform)
    return m.a>0&&Math.abs(m.b)<1e-6
   },null,{timeout:2500})
   console.log(name,mobile?'touch':'mouse','compass passed')
   await page.close()
  }
 }finally{await browser.close()}
})()
