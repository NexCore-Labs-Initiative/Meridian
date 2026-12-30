import {validateMap} from './map-validation.mjs'
import {fromSketch} from './position.mjs'
import {qualityPlanner} from './quality.mjs'

function key(value){
 if(typeof value!=='string'||!value.trim()||value.includes(':'))throw Error('Invalid local ID: '+value)
 return value
}
function check(map){
 const report=validateMap(map)
 if(!report.ok)throw Error('Invalid map: '+JSON.stringify(report.errors))
 return report.warnings
}

// Each building is a locally validated sketch. Its origin is the position of
// its calibration pivot in the campus east/north plane, in metres.
export function createCampus(buildings,connectors=[]){
 const points={},edges=[],places=new Map(),guides=new Map(),warnings=new Map()
 const walls=[]
 function link(name,a,b,open,stepFree,connector=false){
  const u=points[a],v=points[b]
  const cost=Math.hypot(u.x-v.x,u.y-v.y)
  if(!Number.isFinite(cost)||!cost)throw Error('Invalid link length: '+name)
  edges.push({name,a,b,cost,horizontal:cost,open,stepFree,connector})
 }
 for(const {id,map,origin,landmark} of buildings){
  key(id)
  if(guides.has(id))throw Error('Duplicate building: '+id)
  if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite))throw Error('Invalid origin')
  warnings.set(id,check(map))
  guides.set(id,landmark)
  const local=k=>id+':'+key(k)
  function transform(p){
   const {x,y}=fromSketch(p,map.calibration)
   return {x:x+origin[0],y:y+origin[1]}
  }
  for(const [node,xy] of Object.entries(map.points))points[local(node)]=transform(xy)
  for(const w of map.walls??[])walls.push(w.map(p=>{
   const {x,y}=transform(p)
   return [x,y]
  }))
  for(const e of map.edges)link(local(e.name),local(e.a),local(e.b),e.open,e.stepFree)
  for(const p of map.places){
   const code=local(p.code)
   places.set(code,{...p,building:id,code,node:local(p.node)})
  }
 }
 for(const {id,from,to,open=true,stepFree} of connectors){
  const a=places.get(from),b=places.get(to)
  if(a?.type!=='door'||b?.type!=='door'||a.building===b.building)
   throw Error('Expected doors in different buildings: '+id)
  link(':'+key(id),a.node,b.node,open,stepFree,true)
 }
 // Check transformed geometry too: a crossing is not an implicit entrance.
 const xy=Object.fromEntries(Object.entries(points).map(([k,p])=>[k,[p.x,p.y]]))
 check({points:xy,edges,places:[...places.values()],walls})
 const network={points,edges}
 function landmark(from,node,to,action){
  const [id,here]=node.split(':')
  if(!from.startsWith(id+':')||!to.startsWith(id+':'))return null
  const hint=guides.get(id)?.(from.split(':')[1],here,to.split(':')[1],action)
  return hint?{...hint,node,building:id,references:hint.references.map(r=>({...r,id:id+':'+r.id}))}:null
 }
 function resolve(code){
  const place=places.get(code)
  if(!place)throw Error('Unknown campus place: '+code)
  return place.node
 }
 function route(from,to,{closed=new Set(),stepFree=false}={}){
  for(const name of closed)if(!edges.some(e=>e.name===name))throw Error('Unknown closure: '+name)
  const result=qualityPlanner(network,resolve(to),{closed,stepFree,landmark}).from(resolve(from))
  if(!result)return null
  const transfers=[]
  for(let i=1;i<result.nodes.length;i++){
   const a=result.nodes[i-1],b=result.nodes[i]
   if(a.split(':')[0]===b.split(':')[0])continue
   const e=edges.find(e=>e.connector&&((e.a===a&&e.b===b)||(e.a===b&&e.b===a)))
   transfers.push({edge:e.name,from:a,to:b,metres:e.cost})
  }
  return {...result,transfers}
 }
 return {network,places,warnings,landmark,route,resolve}
}
