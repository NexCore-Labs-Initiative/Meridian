const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const match=require('../docs/phase04/MAB-02/location')
const zone={verified:true,node:'west',latitude:0,longitude:0,radius:15}
const fix={latitude:0,longitude:0,accuracy:4}
assert.equal(match(fix,[zone]),'west')
assert.equal(match({...fix,accuracy:35},[zone]),null)
assert.equal(match({...fix,latitude:.00012},[zone]),null)
assert.equal(match(fix,[zone,{...zone,node:'south'}]),null)
assert.equal(match(fix,[]),null)
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../docs/phase04/MAB-02/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(3000)
  await page.addInitScript(()=>{
    window.calls=0
    Object.defineProperty(navigator,'permissions',{value:{query:async()=>({state:'granted'})}})
    Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,fail){
      window.calls++
      window.ok=ok
      window.fail=fail
    }}})
  })
  await page.goto(file)
  assert.equal(await page.evaluate(()=>calls),0)
  assert.equal(await page.isVisible('#locate'),false)
  const choose=async code=>{await page.fill('#q',code);await page.press('#q','Enter')}
  await choose('A204')
  assert.equal(await page.evaluate(()=>state.path),null)
  assert.ok(await page.isDisabled('#locate'))
  await page.selectOption('#start','0')
  await page.click('#action')
  await page.click('#action')
  await page.click('#action')
  await choose('A106')
  assert.equal(await page.evaluate(()=>state.here),'0:8')
  await choose('A204')
  for(let i=0;i<24 && !await page.evaluate(()=>state.arrived);i++)await page.click('#action')
  await choose('A201')
  assert.deepEqual(await page.evaluate(()=>[state.here,f,state.path.nodes.at(-1)]),['A-204',1,'A-201'])
  await page.click('#lang')
  assert.equal(await page.evaluate(()=>state.here),'A-204')
  await page.click('#sheet')
  await page.selectOption('#start','1')
  assert.equal(await page.evaluate(()=>state.here),'south')
  // Synthetic arrival zones are injected only into this test page.
  await page.evaluate(async zone=>{window.testControl=locationControl([zone]);await testControl.auto()},zone)
  await page.evaluate(coords=>ok({coords}),fix)
  assert.equal(await page.evaluate(()=>state.here),'west')
  if(!await page.isVisible('#locate'))await page.click('#sheet')
  await page.evaluate(()=>testControl.render())
  await page.click('#locate')
  await page.evaluate(()=>fail({code:1}))
  assert.match(await page.innerText('#locationNote'),/يُسمح/)
  assert.equal(await page.evaluate(()=>state.here),'west')
  if(!await page.isVisible('#locate'))await page.click('#sheet')
  await page.evaluate(()=>testControl.render())
  await page.click('#locate')
  await page.evaluate(()=>testControl.cancel())
  await page.evaluate(coords=>ok({coords}),fix)
  assert.deepEqual(errors,[])
  console.log('Location matching, permission denial and virtual continuity passed')
 }finally{await browser.close()}
})()
