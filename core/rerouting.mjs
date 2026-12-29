import {qualityPlanner} from './quality.mjs'
import routesFrom from '../assets/routing.js'
import {createNavigation} from './navigation.mjs'

// One session per destination. All geometry is in local metres, time in ms.
export function createRerouter({points,edges}, initial, {cooldownMs=8000,stepFree=false,landmark,quality=false}={}) {
  if (!Number.isFinite(cooldownMs)||cooldownMs<0) throw RangeError('Invalid cooldown')
  const destination=initial.at(-1)
  const metric=edges.map(e=>{
    const a=points[e.a],b=points[e.b]
    const cost=Math.hypot(a.x-b.x,a.y-b.y)
    if(!Number.isFinite(cost)||!cost)throw RangeError('Invalid geometry')
    return {...e,cost,horizontal:cost,open:!!e.open&&(!stepFree||e.stepFree===true)}
  })
  const known=new Set(metric.map(e=>e.name))
  if(known.size!==metric.length)throw Error('Duplicate edge ID')
  const network={points,edges:metric}
  let closed=new Set(),tree,clock=-Infinity,lastFix=-Infinity,lastChange=-Infinity
  const planner=()=>qualityPlanner(network,destination,{landmark,closed})
  let ranked=quality?planner():null
  const selected=ranked?.from(initial[0])
  if(quality&&!selected)throw Error('No eligible route')
  let route=[...(selected?.nodes??initial)]
  let nav=createNavigation(network,route,{landmark})
  let junctionWait=null
  let pending=null,finished=route.length===1
  function setClosed(names){
    const next=new Set(names)
    for(const id of next)if(!known.has(id))throw Error('Unknown closure: '+id)
    if(next.size===closed.size&&[...next].every(id=>closed.has(id)))return
    closed=next
    tree=null
    if(quality)ranked=planner()
    if(!finished && route.some((n,i)=>i>0&&metric.some(e=>closed.has(e.name)&&
      ((e.a===n&&e.b===route[i-1])||(e.b===n&&e.a===route[i-1]))))) pending='closure'
  }
  // One reverse shortest-path tree serves both exits, even after a second detour.
  function plan(edge,fraction){
    if(quality)return ranked.fromEdge(edge.name,fraction)
    tree??=routesFrom({points:new Map(Object.entries(points)),edges:metric},destination,{closed})
    let best=null
    for(const [exit,other,portion] of [[edge.a,edge.b,fraction],[edge.b,edge.a,1-fraction]]){
      const suffix=tree(exit)
      if(!suffix||suffix.links.includes(edge))continue
      const metres=portion*edge.cost+suffix.cost
      if(!best||metres<best.metres){
        const waypoints=[...suffix.nodes].reverse()
        // The internal leading edge preserves the matcher's original fraction.
        best={metres,waypoints,nodes:[other,...waypoints],exit}
      }
    }
    return best
  }
  function update(match,now,estimate){
    const result=(status,navigation=null,change=null)=>({
      status,destination,navigation,change
    })
    if(finished)return result('finished')
    if(!Number.isFinite(now)||now<=clock)return result('ignored')
    clock=now
    const edge=metric.find(e=>e.name===match?.edge&&e.open&&!closed.has(e.name))
    const stamp=match?.point?.timestamp
    const fresh=edge&&match.reason==='matched'&&Number.isFinite(match.fraction)&&
      match.fraction>=0&&match.fraction<=1&&Number.isFinite(stamp)&&stamp>lastFix&&stamp<=now&&now-stamp<8000
    if(fresh)lastFix=stamp
    let navigation=null
    if(!pending){
      navigation=nav.update(fresh||match?.reason==='ambiguous'?match:null,now,estimate)
      if(match?.reason==='ambiguous'&&navigation.observed)lastFix=estimate.point.timestamp
      if(navigation.state==='arrived'){finished=true;return result('finished',navigation)}
      if(navigation.state!=='off-route'||!navigation.observed||!fresh){
        junctionWait=null
        return result('tracking',navigation)
      }
      // A lagging fix close to the next junction may still name the previous edge.
      // Wait for a stable interior match instead of routing from the wrong side.
      const boundary=Math.min(match.fraction,1-match.fraction)*edge.cost
      if(estimate?.uncertainty>1 && boundary<2*estimate.uncertainty){
        // Bound the delay for a walker who stops or stays on a short segment.
        if(junctionWait?.edge!==edge.name)junctionWait={edge:edge.name,since:now}
        if(now-junctionWait.since<5000)return result('awaiting-fix',navigation)
      }
      junctionWait=null
      if(now-lastChange<cooldownMs)return result('cooldown',navigation)
    }
    if(!fresh)return result('awaiting-fix')
    const chosen=plan(edge,match.fraction)
    if(!chosen){pending='unreachable';return result(pending)}
    const reason=pending??'deviation'
    pending=null
    lastChange=now
    route=chosen.nodes
    nav=createNavigation(network,route,{landmark})
    const change={reason,from:{edge:edge.name,fraction:match.fraction},
      waypoints:chosen.waypoints,metres:chosen.metres}
    return result('rerouted',nav.update(match,now,estimate),change)
  }
  return {update,setClosed,destination,...(quality?{initialPlan:selected}:{})}
}
