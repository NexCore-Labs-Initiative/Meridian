const Navigation = (() => {
  const graph = typeof module === 'undefined' ? building : require('./building')
  const solve = typeof module === 'undefined' ? routesFrom : require('./routing')
  const point = key => graph.points.get(key)
  const timing = { speed: 1.2, lift: 25, stairs: 18 }
  function seconds(path) {
    if (!path) return null
    return Math.ceil(path.metres / timing.speed +
      path.links.reduce((sum, edge) => sum + (timing[edge.kind] || 0), 0))
  }
  function direction(a,b) {
    const [x,y] = point(a).xy, [u,v] = point(b).xy
    if (point(a).floor !== point(b).floor) return null
    return x === u ? (v < y ? 0 : 2) : (u > x ? 1 : 3)
  }
  function turn(prev,a,b) {
    const to = direction(a,b), from = prev ? direction(prev,a) : null
    if (to === null) return 'transfer'
    if (from === null) return ['north','east','south','west'][to]
    return ['straight','right','back','left'][(to-from+4)%4]
  }
  function create(origin,destination) {
    let here = origin, prev = null, path, choices, changed = false, options = {}
    function update(nextOptions=options) {
      options = nextOptions
      const routeTo = solve(graph,here,options)
      path = routeTo(destination)
      choices = []
      if (here !== destination) for (const edge of graph.edges) {
        const to = edge.a === here ? edge.b : edge.b === here ? edge.a : null
        if (!to || !edge.open || options.closed?.has(edge.name) ||
            (options.stepFree && edge.stepFree !== true)) continue
        choices.push({to,edge})
      }
      return {here,prev,path,choices,changed,routeTo,eta:seconds(path),arrived:here===destination}
    }
    function move(to) {
      if (!choices.some(c=>c.to===to)) throw new RangeError('Unavailable move')
      changed = to !== path?.nodes[1]
      prev = here
      here = to
      return update()
    }
    update()
    return {update,move}
  }
  return {create,turn,seconds,timing}
})()
if(typeof module!=='undefined') module.exports=Navigation
