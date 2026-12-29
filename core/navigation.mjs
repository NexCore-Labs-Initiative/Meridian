// Consume chronological matcher outputs on a simple path in east/north metres.
export function createNavigation({points,edges}, nodes, {arrivalRadius=3, gapMs=8000, landmark}={}) {
  if (!nodes.length || new Set(nodes).size!==nodes.length ||
      !nodes.every(n=>Number.isFinite(points[n]?.x)&&Number.isFinite(points[n]?.y)) ||
      ![arrivalRadius,gapMs].every(n=>Number.isFinite(n)&&n>0)) throw RangeError('Invalid path or settings')
  const open=edges.filter(e=>e.open)
  const byName=new Map(open.map(e=>[e.name,e]))
  if(byName.size!==open.length)throw Error('Duplicate segment name')
  let total=0
  const path=new Map()
  const cues=[]
  const legs=nodes.slice(1).map((to,index)=>{
    const from=nodes[index]
    const links=open.filter(e=>e.a===from&&e.b===to||e.a===to&&e.b===from)
    if(links.length!==1)throw Error('Expected a unique open segment')
    const edge=links[0]
    const dx=points[to].x-points[from].x,dy=points[to].y-points[from].y
    const length=Math.hypot(dx,dy)
    if(!length)throw Error('Zero-length segment')
    const leg={from,dx,dy,length,start:total,forward:edge.a===from}
    total+=length
    path.set(edge.name,leg)
    return leg
  })
  for(let i=1;i<legs.length;i++){
    const a=legs[i-1],b=legs[i]
    const angle=Math.atan2(a.dx*b.dy-a.dy*b.dx,a.dx*b.dx+a.dy*b.dy)
    const junction=open.filter(e=>e.a===b.from||e.b===b.from).length>2
    const type=Math.abs(angle)<=Math.PI/3?'straight':angle>0?'left':'right'
    if(junction||type!=='straight')cues.push({node:b.from,at:b.start,type})
    if(landmark){
      const cue=landmark(a.from,b.from,nodes[i+1],type)
      // A turn into a courtyard already announces the crossing.
      const duplicate=cue && cue.action==='straight' && legs[i-2]?.cue?.references
        .some(ref=>cue.references.some(r=>r.id===ref.id))
      if(!duplicate)a.cue=cue
    }
  }
  const announced=new Set()
  let state,clock,progress,lastTime,confirmed,near,away,back,previous
  function reset(){
    announced.clear()
    state=total?'waiting':'same-zone'
    clock=lastTime=-Infinity
    progress=previous=null
    confirmed=near=away=back=0
  }
  reset()
  function snapshot(events=[],observed=false){
    const next=cues[confirmed]
    return {state,observed,events,progress,remaining:progress===null?null:total-progress,
      next:next&&state!=='arrived'&&state!=='off-route'?{...next}:null}
  }
  function update(match,now,estimate){
    if(!Number.isFinite(now)||now<=clock||!total||state==='arrived')return snapshot()
    clock=now
    const gap=now-lastTime>=gapMs
    if(gap){near=away=back=0;previous=null}
    const radius=Math.min(arrivalRadius,total*.45)
    const end=points[nodes.at(-1)]
    const raw=estimate?.point
    // At a tied junction we can confirm proximity, never a new segment or turn.
    // A run of ties can outlast the gap timer near several short segments.
    // Require prior approach evidence and a fresh three-fix sequence after a gap.
    const remaining=progress===null?Infinity:total-progress
    const terminalTie=match?.candidates?.some(id=>path.get(id)===legs.at(-1))
    const approaching=state==='on-route' && !gap && remaining<=8
    const reacquired=terminalTie && state!=='off-route' && remaining<=20
    if((approaching||reacquired) && match?.reason==='ambiguous' &&
       estimate?.accepted && estimate.state==='live' && raw?.timestamp>lastTime &&
       raw.timestamp<=now && now-raw.timestamp<gapMs && Math.hypot(raw.x-end.x,raw.y-end.y)<=radius){
      lastTime=raw.timestamp
      away=back=0
      return confirmArrival([],estimate)
    }
    const leg=path.get(match?.edge)
    if(match?.reason!=='matched'||!byName.has(match.edge)||!(match.fraction>=0&&match.fraction<=1)
       ||!Number.isFinite(match.fraction)||!Number.isFinite(match.point?.timestamp)
       ||match.point.timestamp<=lastTime||match.point.timestamp>now||now-match.point.timestamp>=gapMs){
      near=away=back=0
      if(gap&&progress!==null)state='signal-lost'
      return snapshot()
    }
    lastTime=match.point.timestamp
    const events=[]
    if(!leg){
      // A fix just beyond the final node may snap to an adjoining segment.
      const edge=byName.get(match.edge)
      const a=points[edge.a],b=points[edge.b]
      const length=Math.hypot(a.x-b.x,a.y-b.y)
      const along=match.fraction*length
      const ends=[[edge.a,along],[edge.b,length-along]]
      if(!gap && state==='on-route' && total-progress<=8 && ends.some(([id,d])=>id===nodes.at(-1)&&d<=radius)){
        away=back=0
        return confirmArrival([],estimate)
      }
      // Avoid declaring a deviation while the position envelope still overlaps the route.
      const margin=Math.max(4,2*(estimate?.uncertainty??0))
      const overlaps=raw && legs.some(({from,dx,dy,length})=>{
        const x=raw.x-points[from].x,y=raw.y-points[from].y
        const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(length*length)))
        return Math.hypot(x-t*dx,y-t*dy)<margin
      })
      if(overlaps||ends.some(([id,d])=>nodes.includes(id)&&d<4)){
        if(gap&&progress!==null)state='signal-lost'
        near=away=back=0
        return snapshot()
      }
      near=back=0
      previous=null
      if(++away>=3&&state!=='off-route'){
        state='off-route'
        events.push({type:'off-route'})
      }
      return snapshot(events,true)
    }
    away=0
    if(state==='off-route')events.push({type:'rejoined'})
    const current=leg.start+leg.length*(leg.forward?match.fraction:1-match.fraction)
    if(previous===null){
      // Reacquisition updates position without inventing missed manoeuvres.
      confirmed=cues.filter(c=>c.at<current).length
      progress=current
    }
    if(current<progress-4){
      near=0
      if(++back<2)return snapshot([],true)
      events.push({type:'backtrack'})
      confirmed=cues.filter(c=>c.at<current).length
      progress=current
    }else progress=Math.max(progress,current)
    back=0
    state='on-route'
    while(cues[confirmed]&&current>=cues[confirmed].at+1.5){
      events.push({...cues[confirmed++]})
    }
    // Only a fresh on-path match on the incoming leg can announce a landmark.
    const metres=leg.start+leg.length-current
    if(leg.cue && !announced.has(leg) && current>=progress && metres>0 && metres<=10 &&
       !events.some(e=>e.type==='backtrack') && !(cues[confirmed]?.at<current)){
      announced.add(leg)
      events.push({type:'landmark',...leg.cue,metres})
    }
    previous=current
    if(total-current<=radius)return confirmArrival(events,estimate)
    near=0
    return snapshot(events,true)
  }
  function confirmArrival(events,estimate){
    // Require extra evidence while moving through a noisy junction.
    const needed=estimate?.moving && estimate.uncertainty>arrivalRadius/2 ? 5 : 3
    if(++near>=needed){
      state='arrived'
      progress=total
      events.push({type:'arrived',node:nodes.at(-1)})
    }
    return snapshot(events,true)
  }
  return {update,reset}
}
