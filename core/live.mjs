// Browser adapter. No DOM, permissions, storage, timers or network access.
import {fromSketch} from './position.mjs'
import {alignedPlane,acquisition} from './alignment.mjs'
export {registration,alignedPlane} from './alignment.mjs'
import {createFusionTracker} from './fusion.mjs'
import {corridorNetwork} from './matching.mjs'
import {scienceLandmark} from './landmarks.mjs'
import {createRerouter} from './rerouting.mjs'

export {scienceLandmark}

export function connect(graph,reference,drawing){
 const scale=reference.metresPerPixel
 const plane=alignedPlane(reference)
 const gate=acquisition()
 const points=Object.fromEntries([...graph.points].map(([id,{xy}])=>
  [id,fromSketch(xy,{...reference,a:scale,b:0})]))
 const network={points,edges:graph.edges}
 const edges=new Map(graph.edges.map(edge=>[edge.name,edge]))
 const match=corridorNetwork(network)({maxAccuracy:5,maxOffset:3})
 const tracker=createFusionTracker()
 let engine,route,key,stamp=-Infinity,manual=false
 function linksFor(nodes){
  return nodes.slice(1).map((to,i)=>{
   const from=nodes[i]
   const link=graph.edges.find(e=>e.open&&((e.a===from&&e.b===to)||(e.a===to&&e.b===from)))
   if(!link)throw Error('Missing route segment')
   return link
  })
 }
 function select(id,shortest){
  if(id!==key||(!engine&&shortest)){
   if(id!==key)manual=false
   key=id
   route=engine=null
   if(shortest){
    engine=createRerouter(network,shortest.nodes,{quality:true,landmark:scienceLandmark})
    const {nodes}=engine.initialPlan
    route={nodes,links:linksFor(nodes)}
   }
  }
  return route
 }
 function stop(){
  gate.reset()
  tracker.reset()
  match.reset()
  stamp=-Infinity
  const restore=!!route?.origin
  engine=route=null
  return restore
 }
 function observe(fix,now,navigating){
  const sample=plane.fromFix(fix)
  const decision=gate.check(sample,now)
  if(decision==='ignore')return {ignored:true}
  if(decision==='wait')return {pending:true}
  if(decision==='reject'){interrupt(now);return {rejected:true}}
  if(sample.timestamp-stamp>=8000){tracker.reset();match.reset()}
  const estimate=tracker.update(sample,now)
  if(!estimate.accepted){
   if(navigating&&!manual)engine?.update(null,now)
   return {rejected:true}
  }
  gate.commit(sample.timestamp)
  stamp=sample.timestamp
  const {x,y}=estimate.point
  const result={px:reference.x+x/scale,py:reference.y-y/scale}
  const accuracy=Math.max(sample.accuracy,estimate.uncertainty)
  const matched=match.update(estimate,accuracy)
  const edge=edges.get(matched.edge)
  if(edge){
   const a=drawing[edge.a],b=drawing[edge.b]
   result.point=a.map((v,i)=>v+(b[i]-v)*matched.fraction)
  }
  // Never infer motion from compass orientation or advance on an uncertain fix.
  if(!engine||manual||!navigating)return result
  if(accuracy>5){
   engine.update(null,now)
   return result
  }
  const {navigation,change}=engine.update(matched,now,estimate)
  if(change){
   // Clip the first segment to the matched position, preserving the confirmed
   // origin selector. The temporary origin lives only for this tracking session.
   const nodes=change.waypoints
   const fraction=nodes[0]===edge.a?matched.fraction:1-matched.fraction
   const first={...edge,cost:edge.cost*fraction}
   route={origin:result.point,nodes:['liveStart',...nodes],links:[first,...linksFor(nodes)]}
   result.rerouted=true
  }
  if(navigation?.observed&&['on-route','arrived'].includes(navigation.state)){
   result.remaining=navigation.remaining
   result.arrived=navigation.state==='arrived'
  }
  return result
 }
 function interrupt(now){
  if(engine&&!manual)engine.update(null,now)
 }
 return {select,observe,stop,interrupt,takeControl(){manual=true}}
}
