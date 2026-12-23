const rooms=[[315,200,315,170],[480,200,480,170],[645,200,645,170],[720,320,750,320],[640,440,640,470],[320,440,320,470],[240,265,210,265]]
const ring=[[240,200],...rooms.slice(0,3),[720,200],rooms[3],[720,440],rooms[4],[480,440],rooms[5],[240,440],[240,320],rooms[6]]
const id=(i,l)=> (i===6?'LAB-':'A-')+(l+1)+'0'+(i===6?1:i+1)
const building = (() => {
  const points = new Map(), edges = []
  const add = (key, floor, xy) => points.set(key, {floor, xy})
  function connect(a, b, kind = 'walk', name = a + '/' + b) {
    const [x, y] = points.get(a).xy, [u, v] = points.get(b).xy
    // Cost in decimetres. Both vertical links span one nominal 4 m storey.
    const horizontal = Math.hypot(x-u, y-v)
    edges.push({a, b, name, kind, horizontal, cost: kind === 'walk' ? horizontal : 40,
      stepFree: kind !== 'stairs', open: true})
  }
  for (const floor of [0, 1]) {
    const node = j => floor + ':' + j
    ring.forEach((xy, j) => add(node(j), floor, xy))
    ring.forEach((_, j) => connect(node(j), node((j+1) % ring.length)))
    rooms.forEach((xy, i) => {
      const door = id(i, floor)
      add(door, floor, xy.slice(2))
      connect(node(ring.indexOf(xy)), door)
    })
    for (const [kind, j] of [['lift',4], ['stairs',0]]) {
      add(node(kind), floor, [ring[j][0],170])
      connect(node(j), node(kind))
    }
  }
  for (const kind of ['lift','stairs']) connect('0:'+kind, '1:'+kind, kind, kind)
  add('parking',0,[480,617])
  add('south',0,[480,570])
  add('west',0,[80,320])
  connect('parking','south')
  connect('south','0:8')
  connect('west','0:11')
  // No real-world GPS mapping exists for the fictional MAB.
  const arrivalZones = []
  return {points, edges, arrivalZones, starts:['parking','south','west']}
})()
if (typeof module !== 'undefined') module.exports = building
