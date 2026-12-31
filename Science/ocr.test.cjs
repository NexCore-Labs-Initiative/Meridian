const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.SCIENCE_URL||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href

async function run(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  p.setDefaultTimeout(6000)
  await p.goto(url)
  const start=await p.inputValue('#start')
  const samples=await p.evaluate(async()=>{
   await document.fonts.ready
   const preview=document.createElement('canvas')
   preview.width=560;preview.height=160
   const ctx=preview.getContext('2d')
   const results=[]
   for(const code of SignReader.codes){
    const plate=await SignReader.plate(code)
    results.push([code,await SignReader.scan(plate,plate)])
   }
   for(const code of ['0042','0073B','A 0052','0042 / 0052','','2025','0000','10042']){
    ctx.fillStyle='white';ctx.fillRect(0,0,560,160)
    ctx.font='bold 52px Arial';ctx.fillStyle='black'
    code.split(' / ').forEach((part,i)=>ctx.fillText(part,40+300*i,95))
    results.push([code,await SignReader.scan(preview,preview)])
   }
   return results
  })
  console.log(samples)
  for(const [code,result] of samples)assert.equal(result,!code||['2025','0000','10042'].includes(code)?null:code)
  // Two consecutive real video frames from an in-memory sign, no device access.
  await p.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=640;canvas.height=360
   const ctx=canvas.getContext('2d')
   const paint=()=>{
    ctx.fillStyle='white';ctx.fillRect(0,0,640,360)
    ctx.font='bold 52px Arial';ctx.fillStyle='black';ctx.fillText('0042',200,180)
   }
   paint()
   window.paintTimer=setInterval(paint,100)
   window.mockStream=canvas.captureStream(10)
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>mockStream}})
  })
  await p.tap('#scan')
  await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('0042'))
  assert.equal(await p.isVisible('#accept'),false)
  assert.equal(await p.inputValue('#start'),start)
  assert.equal(await p.evaluate(()=>{
   clearInterval(paintTimer)
   return mockStream.getTracks()[0].readyState
  }),'ended')
  console.log('Offline glyphs, automatic capture, stream shutdown and unverified sign isolation passed')
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
