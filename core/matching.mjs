// Coordinates are local metres. A graph snapshot is shared by independent walks.
const distance = (p,q) => Math.hypot(p.x-q.x,p.y-q.y)

export function corridorNetwork({points,edges}, closed=new Set()) {
  const ids = Object.keys(points)
  const index = new Map(ids.map((id,i)=>[id,i]))
  const paths = ids.map((_,i)=>ids.map((_,j)=>i===j ? 0 : Infinity))
  const segments = []
  const names = new Set()
  for (const {name,a,b,open} of edges) {
    if (!open || closed.has(name)) continue
    const i=index.get(a), j=index.get(b)
    if (i===undefined || j===undefined || !name || names.has(name)) throw Error('Invalid edge: '+name)
    const start={...points[a]}, end={...points[b]}
    const length=distance(start,end)
    if (!(length>0 && Number.isFinite(length))) throw Error('Invalid geometry: '+name)
    paths[i][j]=paths[j][i]=length
    names.add(name)
    segments.push({name,i,j,length,start,dx:end.x-start.x,dy:end.y-start.y})
  }
  // Shortest walk between endpoints. Crossings are connected only by graph nodes.
  for (let k=0;k<ids.length;k++) for (const row of paths) {
    for (let j=0;j<ids.length;j++) row[j]=Math.min(row[j],row[k]+paths[k][j])
  }
  function project(p,s) {
    const fraction=Math.max(0,Math.min(1,((p.x-s.start.x)*s.dx+(p.y-s.start.y)*s.dy)/s.length**2))
    const point={x:s.start.x+fraction*s.dx,y:s.start.y+fraction*s.dy}
    const along=fraction*s.length
    return {point,edge:s.name,fraction,offset:distance(p,point),ends:[[s.i,along],[s.j,s.length-along]]}
  }
  function walkDistance(p,q) {
    if (p.edge===q.edge) return distance(p.point,q.point)
    let best=Infinity
    for (const [a,u] of p.ends) for (const [b,v] of q.ends)
      best=Math.min(best,u+paths[a][b]+v)
    return best
  }
  return function createMatcher({maxOffset=6,maxAccuracy=10,memoryMs=8000,speedLimit=3}={}) {
    if (![maxOffset,maxAccuracy,memoryMs,speedLimit].every(v=>Number.isFinite(v)&&v>0))
      throw RangeError('Invalid matching settings')
    let last, clock=-Infinity
    const skip=reason=>({reason,point:null,edge:null})
    function match(fix, uncertainty) {
      const {x,y,timestamp,accuracy}=fix??{}
      if (![x,y,timestamp,accuracy].every(Number.isFinite)||accuracy<=0) return skip('invalid')
      if (timestamp<=clock) return skip('order')
      clock=timestamp
      if (last && timestamp-last.timestamp>=memoryMs) last=null
      if (accuracy>maxAccuracy) return skip('weak')
      const radius=Math.min(maxOffset,Math.max(1.5,accuracy*1.5))
      const candidates=[]
      let blocked=false
      for (const s of segments) {
        const c=project(fix,s)
        if (c.offset>radius) continue
        c.score=c.offset
        if (last) {
          const travel=walkDistance(last,c)
          const dt=(timestamp-last.timestamp)/1000
          if (travel>speedLimit*dt+accuracy+last.accuracy) {blocked=true;continue}
          // Penalize detours through remote junctions, not ordinary forward movement.
          c.score+=Math.max(0,travel-distance(last.point,c.point))*0.6
        }
        candidates.push(c)
      }
      if (!candidates.length) return skip(blocked?'disconnected':'outside')
      candidates.sort((a,b)=>a.score-b.score)
      const [best,second]=candidates
      // Raw callers have no filtered spread. Retain the raw-fix tie band.
      const tie=uncertainty===undefined ? Math.min(1.5,accuracy*.2)
        : Math.min(1.5,accuracy/4,uncertainty*.39)
      if(second && second.score-best.score<=tie){
        // A tie cannot identify a turn. Preserve contenders for endpoint checks.
        return {...skip('ambiguous'), candidates:candidates.filter(c=>c.score-best.score<=tie).map(c=>c.edge)}
      }
      last={...best,accuracy,timestamp}
      return {reason:'matched',edge:best.edge,point:{...best.point,timestamp},fraction:best.fraction,offset:best.offset}
    }
    return {
      match,
      reset(){last=null;clock=-Infinity},
      // Consume the existing position filter without interpreting held points as fresh.
      update(result,accuracy){
        if (result.state!=='live'||result.reason==='recovered'||result.reason==='initial') {last=null;clock=-Infinity}
        if (result.state!=='live'||!result.accepted) return skip(result.reason==='tick'&&result.state==='live'?'missing':result.reason==='tick'?result.state:result.reason)
        return match({...result.point,accuracy},result.uncertainty)
      }
    }
  }
}
