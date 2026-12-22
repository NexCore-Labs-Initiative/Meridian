// Dijkstra over a small undirected pedestrian graph. Rebuild the tree only
// when the origin, accessibility preference or set of closures changes.
function routesFrom(graph, start, {stepFree = false, closed = new Set()} = {}) {
  if (!graph.points.has(start)) throw new RangeError('Unknown start: '+start)
  const adj = new Map(Array.from(graph.points.keys(), key => [key, []]))
  for (const edge of graph.edges) {
    const {a,b,cost,name} = edge
    if (!adj.has(a) || !adj.has(b) || !Number.isFinite(cost) || cost < 0)
      throw new Error('Invalid edge: '+name)
    if (!edge.open || closed.has(name) || (stepFree && edge.stepFree !== true)) continue
    adj.get(a).push([b,edge])
    adj.get(b).push([a,edge])
  }
  const costs = new Map([[start,0]]), previous = new Map(), pending = new Set([start])
  while (pending.size) {
    let here
    for (const key of pending)
      if (here === undefined || costs.get(key) < costs.get(here)) here = key
    pending.delete(here)
    for (const [next,edge] of adj.get(here)) {
      const value = costs.get(here) + edge.cost
      if (value >= (costs.get(next) ?? Infinity)) continue
      costs.set(next,value)
      previous.set(next,{here,edge})
      pending.add(next)
    }
  }
  return function routeTo(end) {
    if (!costs.has(end)) return null
    const nodes = [end], links = []
    let horizontal = 0
    while (end !== start) {
      const {here,edge} = previous.get(end)
      horizontal += edge.horizontal
      links.unshift(edge)
      nodes.unshift(here)
      end = here
    }
    return {nodes,links,metres:horizontal/10,cost:costs.get(nodes.at(-1)) }
  }
}
if (typeof module !== 'undefined') module.exports = routesFrom
