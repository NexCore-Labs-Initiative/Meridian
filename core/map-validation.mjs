// Single-level, undirected sketch. Coordinates and wall endpoints use the same units.
const xy=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
const id=x=>typeof x==='string'&&x.trim().length>0
const pair=(a,b)=>JSON.stringify([a,b].sort())
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
const sign=x=>Math.abs(x)<1e-8?0:Math.sign(x)
function intersects(a,b,c,d){
 for(const i of [0,1]){
  if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false
 }
 return sign(cross(a,b,c))*sign(cross(a,b,d))<=0 &&
        sign(cross(c,d,a))*sign(cross(c,d,b))<=0
}

export function validateMap(map,expected={}){
 const errors=[],warnings=[]
 const error=(code,...items)=>errors.push({code,items})
 const warn=(code,...items)=>warnings.push({code,items})
 const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
 if(!record(map?.points)||!Array.isArray(map.edges)||!Array.isArray(map.places)){
  error('invalid-map')
  return {ok:false,errors,warnings}
 }
 const {points,edges,places,planPoints,labGroups={},walls=[]}=map
 const ids=Object.keys(points)
 const adj=new Map(ids.map(k=>[k,[]]))
 if(!ids.length)error('empty-map')
 function checkCoordinates(coords,layer){
  const seen=new Map()
  for(const key of ids){
   const p=coords?.[key]
   if(!id(key)||!xy(p)){error('invalid-point',layer,key);continue}
   if(seen.has(p.join()))error('duplicate-position',layer,seen.get(p.join()),key)
   seen.set(p.join(),key)
  }
 }
 checkCoordinates(points,'sketch')
 if(planPoints!==undefined)checkCoordinates(planPoints,'drawing')
 const links=new Set(),names=new Set(),open=[]
 for(const [i,e] of edges.entries()){
  if(!id(e?.name)||typeof e.open!=='boolean'){error('invalid-edge',i);continue}
  const {name,a,b}=e
  if(names.has(name))error('duplicate-edge-name',name)
  names.add(name)
  if(!adj.has(a)||!adj.has(b)){error('missing-endpoint',name,a,b);continue}
  if(a===b){error('self-loop',name);continue}
  if(links.has(pair(a,b)))error('duplicate-link',name)
  links.add(pair(a,b))
  if(!xy(points[a])||!xy(points[b]))continue
  const distance=Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1])
  if(!Number.isFinite(distance)||!distance||!Number.isFinite(e.cost)||e.cost<=0||
     Math.abs(e.cost-distance)>1e-6||e.horizontal!==e.cost)error('invalid-length',name)
  if(!e.open)continue
  adj.get(a).push(b)
  adj.get(b).push(a)
  open.push(e)
 }
 function checkCrossings(coords,layer){
  for(const [i,e] of open.entries()){
   const a=coords?.[e.a],b=coords?.[e.b]
   if(!xy(a)||!xy(b))continue
   for(const f of open.slice(i+1)){
    const c=coords?.[f.a],d=coords?.[f.b]
    if(!xy(c)||!xy(d)||!intersects(a,b,c,d))continue
    const shared=[e.a,e.b].find(k=>k===f.a||k===f.b)
    if(!shared)error('missing-junction',layer,e.name,f.name)
    else{
     const p=coords[shared],u=e.a===shared?b:a,v=f.a===shared?d:c
     if(!sign(cross(p,u,v))&&(u[0]-p[0])*(v[0]-p[0])+(u[1]-p[1])*(v[1]-p[1])>0)
      error('overlap',layer,e.name,f.name)
    }
   }
  }
 }
 checkCrossings(points,'sketch')
 if(planPoints!==undefined)checkCrossings(planPoints,'drawing')
 // Solid wall segments must omit openings. Contact with a solid wall is invalid.
 if(!Array.isArray(walls))error('invalid-walls')
 else if(!walls.length)warn('walls-not-checked')
 else for(const [i,wall] of walls.entries()){
  if(!Array.isArray(wall)||wall.length!==2||!wall.every(xy)||wall[0].join()===wall[1].join()){
   error('invalid-wall',i);continue
  }
  for(const e of open)if(intersects(points[e.a],points[e.b],...wall))error('wall-contact',e.name,i)
 }
 const pins=new Map(),marked=new Set(),doors=[],targets=[]
 for(const [i,p] of places.entries()){
  if(!id(p?.code)||!['door','mark','stairs','room'].includes(p.type)){error('invalid-place',i);continue}
  if(pins.has(p.code))error('duplicate-code',p.code)
  pins.set(p.code,p)
  if(!adj.has(p.node)){error('missing-place-node',p.code,p.node);continue}
  marked.add(p.node)
  ;(p.type==='door'?doors:targets).push(p)
 }
 if(!doors.length)error('no-entrances')
 if(!targets.length)error('no-destinations')
 const labs=new Set()
 if(!record(labGroups))error('invalid-groups')
 else for(const [zone,numbers] of Object.entries(labGroups)){
  if(pins.get(zone)?.type!=='room'||!Array.isArray(numbers)||!numbers.length){
   error('invalid-zone',zone);continue
  }
  for(const n of numbers){
   if(!Number.isSafeInteger(n)||n<=0)error('invalid-lab',zone,n)
   if(labs.has(n))error('duplicate-lab',zone,n)
   labs.add(n)
  }
 }
 for(const [code,node] of Object.entries(expected.pins??{})){
  if(pins.get(code)?.node!==node)error('unexpected-anchor',code,node)
 }
 const reviewed=new Set()
 for(const chain of expected.chains??[]){
  for(let i=1;i<chain.length;i++){
   const key=pair(chain[i-1],chain[i])
   reviewed.add(key)
   if(!links.has(key))error('missing-link',chain[i-1],chain[i])
  }
 }
 if(expected.strict)for(const key of links)if(!reviewed.has(key))error('unreviewed-link',...JSON.parse(key))
 const component=new Map()
 let groups=0
 for(const [key,neighbors] of adj){
  if(!neighbors.length)error('isolated-node',key)
  if(neighbors.length===1&&!marked.has(key))warn('unlabelled-end',key)
  if(component.has(key))continue
  const queue=[key]
  component.set(key,++groups)
  for(const k of queue)for(const next of adj.get(k))if(!component.has(next)){
   component.set(next,groups)
   queue.push(next)
  }
 }
 if(groups>1)error('disconnected',groups)
 let reachable=0
 for(const door of doors)for(const target of targets){
  if(component.get(door.node)===component.get(target.node))reachable++
  else error('unreachable',door.code,target.code)
 }
 const unknown=open.filter(e=>typeof e.stepFree!=='boolean').length
 if(unknown)warn('step-free-unknown',unknown)
 return {ok:!errors.length,counts:{nodes:ids.length,open:open.length,components:groups,
  entrances:doors.length,destinations:targets.length,labs:labs.size,
  pairs:doors.length*targets.length,reachable},errors,warnings}
}
