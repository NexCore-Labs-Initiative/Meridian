const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const mobile of [true,false]){
   const p=await browser.newPage({viewport:{width:mobile?390:1360,height:844},hasTouch:mobile,isMobile:mobile})
   p.setDefaultTimeout(4000)
   let release
   const gate=new Promise(resolve=>release=resolve)
   await p.route('**/Science/science.js*',async route=>{await gate;await route.continue()})
   await p.addInitScript(()=>{
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>new Promise((resolve,reject)=>{
     window.failCamera=()=>reject(new Error('denied'))
     window.allowCamera=()=>{
      const canvas=document.createElement('canvas')
      const stream=canvas.captureStream(5)
      canvas.getContext('2d').fillRect(0,0,100,100)
      resolve(stream)
     }
    })}})
   })
   await p.goto(file,{waitUntil:'commit'})
   const spinner=selector=>p.waitForFunction(sel=>{
    const el=document.querySelector(sel)
    if(!el)return false
    const style=getComputedStyle(el,'::before')
    return style.animationName.includes('locatingSpin')&&+style.opacity>.95
   },selector)
   await spinner('#mapLoading')
   release()
   await p.waitForSelector('#mapLoading',{state:'detached'})
   if(mobile)await p.tap('#lang')
   await p.click('#scan')
   await spinner('#feedback.loading')
   await p.evaluate(()=>failCamera())
   await p.waitForSelector('#camera')
   assert.equal(await p.isVisible('#feedback.loading'),false)
   await p.click('#camera')
   await spinner('#feedback.loading')
   await p.evaluate(()=>allowCamera())
   await p.waitForSelector('#feedback.loading',{state:'detached'})
   assert.ok(await p.isVisible('#feed'))
   await p.click('#exitScan')
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.click('#scan')
   assert.equal(await p.locator('#feedback.loading').evaluate(el=>getComputedStyle(el,'::before').animationName),'none')
   await p.click('#exitScan')
   await p.waitForSelector('#feedback.loading',{state:'detached'})
   await p.close()
   console.log(mobile?'Mobile passed':'Desktop passed')
  }
 }finally{await browser.close()}
})()
