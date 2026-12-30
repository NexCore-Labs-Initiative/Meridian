import {createRequire} from 'node:module'
import {validateMap} from './map-validation.mjs'

// Reviewed ground-floor topology. Keep independent of the browser's live data.
// The lab numbers and their allocation to zones are still provisional.
export function validatePilot(map){
 const report=validateMap(map,{
  pins:{N1:'N1',N2:'N2',N3:'N3',S1:'S1',S2:'S2',S3:'S3',W:'w',W1:'W1',W2:'W2',E:'E2',EN:'E1',
   1:'m1',2:'m2',3:'court',4:'eastCourt',L1:'liftWest',L2:'liftEast',D1:'l',D2:'s2',D3:'d',D4:'s5',
   ADM:'admin',MAT:'math',GEO:'b',CS:'csDoor',STAT:'t2',GL:'glass',PHY:'physics',Q1:'q1',Q2:'q2'},
  strict:true,chains:[
   'W1 t1 a b c d csNorth e csDoor t2 E1','W2 l m1 s1 m2 s2 s3 q1 m3 s4 glass eastCourt q2 physics s5 E2',
   'S1 hall s1 liftWest a N1','admin hall math','S2 s3 c bend N2','S3 s4 liftEast e N3',
   'csNorth court m3','w W1','nw w sw'
  ].map(s=>s.split(' '))
 })
 if(!report.counts)return report
 for(const place of map.places){
  const code=place?.code
  const type=['N1','N2','N3','S1','S2','S3','W','W1','W2','E','EN'].includes(code)?'door':
   ['1','2','3','4'].includes(code)?'mark':/^[DL][1-4]$/.test(code)?'stairs':'room'
  if(place?.type!==type)report.errors.push({code:'unexpected-place-type',items:[code,type]})
 }
 if(!map.planPoints)report.errors.push({code:'missing-drawing'})
 for(const zone of ['Q1','Q2'])if(!map.labGroups?.[zone])report.errors.push({code:'missing-zone',items:[zone]})
 if(report.counts.labs!==6)report.errors.push({code:'unexpected-lab-count'})
 if(report.counts.entrances!==11||report.counts.destinations!==19)
  report.errors.push({code:'unexpected-place-counts'})
 const calibration=map.calibration
 if(!calibration||![calibration.x,calibration.y,calibration.a,calibration.b].every(Number.isFinite)||
    !Math.hypot(calibration.a,calibration.b))report.errors.push({code:'invalid-calibration'})
 report.ok=!report.errors.length
 return report
}

export async function loadPilot(){
 const {chromium}=createRequire(import.meta.url)('playwright')
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage()
  await page.goto(new URL('../index.html',import.meta.url).href)
  return await page.evaluate(()=>({
   places:pins.map(({code,node,type})=>({code,node,type})),
   edges:graph.edges,points:Object.fromEntries([...graph.points].map(([k,v])=>[k,v.xy])),
   planPoints,labGroups,calibration:{x:reference.x,y:reference.y,a:reference.metresPerPixel,b:0}
  }))
 }finally{await browser.close()}
}
