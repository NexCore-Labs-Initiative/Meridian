const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../palm.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const mobile of [false,true]){
  // Exercise the real toolbar after the device compass handler has loaded.
  for(const name of ['index.html','palm.html']){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:850},hasTouch:mobile,isMobile:mobile})
   await page.goto(file.replace('palm.html',name))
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
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:850},hasTouch:mobile,isMobile:mobile})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(file)
   await page.evaluate(()=>document.fonts.ready)
   const view=()=>page.evaluate(()=>{
    const t=new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform)
    return {scale:t.a,x:t.e,y:t.f}
   })
   const box=await page.locator('#map').boundingBox()
   const cx=box.x+box.width/2,cy=box.y+box.height/2
   const room=page.locator('[data-room="1"] rect').first()
   const bounds=await room.boundingBox()
   const rx=bounds.x+bounds.width/2,ry=bounds.y+bounds.height/2
   if(!mobile){
    await page.mouse.move(rx,ry)
    await page.mouse.down()
    await page.mouse.move(rx+60,ry+25,{steps:10})
    await page.mouse.up()
    assert.ok((await view()).x>55)
    await page.mouse.move(cx+80,cy)
    const before=await view()
    await page.mouse.wheel(0,-150)
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#map svg')).transform&&new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform).a>1.45)
    const after=await view()
    assert.ok(Math.abs(after.x-(80-(80-before.x)*after.scale))<1)
    await page.mouse.wheel(0,500)
    await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform).a<1)
    await page.click('#fit')
   }else{
    const client=await page.context().newCDPSession(page)
    const touch=(type,...points)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
    await touch('Start',[rx,ry])
    await touch('Move',[rx+36,ry])
    await touch('End')
    assert.ok((await view()).x>30)
    await touch('Start',[cx-40,cy],[cx+40,cy])
    await touch('Move',[cx-80,cy],[cx+80,cy])
    await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform).a>1.98)
    const two=await view()
    assert.ok(Math.abs(two.scale-2*1.06)<.02)
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id:1,x:cx+80,y:cy}]})
    await touch('Move',[cx-60,cy+15])
    await page.waitForFunction(x=>new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform).e!==x,two.x)
    const one=await view()
    assert.ok(Math.abs(one.x-two.x-20)<2)
    await touch('End')
    await touch('Start',[cx-80,cy],[cx+80,cy])
    await touch('Move',[cx-40,cy],[cx+40,cy])
    await touch('End')
    assert.ok((await view()).scale<1.1)
    await page.tap('#fit')
   }
   await page.waitForFunction(expected=>{const t=new DOMMatrix(getComputedStyle(document.querySelector('#map svg')).transform);return t.a===expected&&Math.abs(t.e)<.01},mobile?1.06:1)
   assert.equal(await page.innerText('#code'),'')
   if(mobile)await page.touchscreen.tap(rx,ry)
   else await page.mouse.click(rx,ry)
   await page.waitForSelector('#panel:not([hidden])',{timeout:1500})
   assert.equal(await page.innerText('#code'),'A-102')
   if(mobile){
    const client=await page.context().newCDPSession(page)
    const y=(await page.locator('#grip').boundingBox()).y+12
    for(const [type,offset] of [['touchStart',0],['touchMove',-30],['touchMove',-90],['touchEnd',null]]){
     await client.send('Input.dispatchTouchEvent',{type,touchPoints:offset===null?[]:[{x:164,y:y+offset}]})
    }
    await page.waitForSelector('#panel[data-size=full]')
    await page.locator('#panel').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    await page.tap('#sheet')
    await page.waitForSelector('#panel[data-size=medium]',{timeout:5000})
    await page.locator('#panel').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    assert.equal(await page.getAttribute('#panel','data-size'),'medium')
   }
   assert.deepEqual(errors,[])
   console.log(mobile?'Touch passed':'Mouse passed')
   await page.close()
  }
 }finally{await browser.close()}
})()
