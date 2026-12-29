import routesFrom from '../assets/routing.js'

// Pilot heuristic. Penalties are ranking units, never physical walking distances.
export function qualityPlanner({points,edges},destination,{landmark,closed=new Set(),stepFree=false}={}){
 const adj=new Map(Object.keys(points).map(id=>[id,[]]))
 const links=[]
 for(const edge of edges){
  if(!edge.open||closed.has(edge.name)||(stepFree&&edge.stepFree!==true))continue
  const {a,b}=edge
  const u=points[a],v=points[b]
  const cost=Math.hypot(u.x-v.x,u.y-v.y)
  if(!Number.isFinite(cost)||cost<=0)throw RangeError('Invalid edge length')
  adj.get(a).push([b,cost])
  adj.get(b).push([a,cost])
  links.push({...edge,cost,horizontal:cost})
 }
 const tree=routesFrom({points:new Map(Object.entries(points)),edges:links},destination)
 const lower=new Map([...adj.keys()].map(id=>[id,tree(id)?.cost??Infinity]))
 function measure(nodes,metres){
  let turns=0,marked=0,decisions=0
  for(let i=1;i<nodes.length-1;i++){
   const [a,b,c]=nodes.slice(i-1,i+2)
   const u=points[a],v=points[b],w=points[c]
   const x=v.x-u.x,y=v.y-u.y,dx=w.x-v.x,dy=w.y-v.y
   const angle=Math.atan2(x*dy-y*dx,x*dx+y*dy)
   const turn=Math.abs(angle)>Math.PI/3
   if(!turn&&adj.get(b).length<=2)continue
   decisions++
   if(turn)turns++
   const action=turn?(angle>0?'left':'right'):'straight'
   if(landmark?.(a,b,c,action))marked++
  }
  const unmarked=decisions-marked
  return {nodes:[...nodes],metres,turns,decisions,marked,unmarked,score:metres+6*turns+3*unmarked}
 }
 function evaluate(nodes){
  let metres=0
  if(nodes.at(-1)!==destination||new Set(nodes).size!==nodes.length)throw Error('Invalid route')
  for(let i=1;i<nodes.length;i++){
   const link=adj.get(nodes[i-1])?.find(([to])=>to===nodes[i])
   if(!link)throw Error('Unavailable segment')
   metres+=link[1]
  }
  return measure(nodes,metres)
 }
 // Start at a node or partway along a matched segment. Only the unwalked
 // fraction counts, but the incoming bearing still matters at the first turn.
 function choose(origins){
  const minimum=Math.min(...origins.map(({nodes,metres})=>metres+lower.get(nodes.at(-1))))
  if(!Number.isFinite(minimum))return null
  const limit=minimum+Math.min(10,minimum*.1)
  let best=null,examined=0
  function visit(nodes,metres){
   const here=nodes.at(-1)
   if(metres+lower.get(here)>limit+1e-8)return
   if(here===destination){
    examined++
    const candidate=measure(nodes,metres)
    if(!best||candidate.score<best.score-1e-8||
      (Math.abs(candidate.score-best.score)<1e-8&&metres<best.metres))best=candidate
    return
   }
   for(const [next,cost] of adj.get(here)){
    if(nodes.includes(next))continue
    nodes.push(next)
    visit(nodes,metres+cost)
    nodes.pop()
   }
  }
  for(const start of origins)visit(start.nodes,start.metres)
  return best&&{...best,minimum,examined}
 }
 function from(start){
  if(!adj.has(start))throw RangeError('Unknown start')
  return choose([{nodes:[start],metres:0}])
 }
 function fromEdge(name,fraction){
  if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw RangeError('Invalid fraction')
  const edge=links.find(e=>e.name===name)
  if(!edge)return null
  const {a,b,cost}=edge
  const result=choose([{nodes:[b,a],metres:cost*fraction},{nodes:[a,b],metres:cost*(1-fraction)}])
  return result&&{...result,waypoints:result.nodes.slice(1)}
 }
 return {from,fromEdge,evaluate}
}
