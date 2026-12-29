import {createRequire} from 'node:module'
const {chromium} = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({channel:'msedge'})
let scenarios
try {
  const page = await browser.newPage()
  await page.goto(new URL('../index.html', import.meta.url).href)
  scenarios = await page.evaluate(() => {
    const routes = []
    for (const door of pins.filter(p=>p.type==='door')) {
      const routeTo = routesFrom(graph,door.node)
      for (const zone of Object.keys(labGroups)) {
        const route = routeTo(find(zone).node)
        if (!route) throw Error('Unreachable: '+door.code+' to '+zone)
        routes.push({name:door.code+' to '+zone, nodes:route.nodes, edges:route.links.map(e=>e.name), points:route.nodes.map(k=>graph.points.get(k).xy)})
      }
    }
    return {routes, places:pins.map(({code,node,type})=>({code,node,type})), edges:graph.edges, points:Object.fromEntries([...graph.points].map(([k,v])=>[k,v.xy])), calibration:{x:reference.x,y:reference.y,a:reference.metresPerPixel,b:0}}
  })
} finally { await browser.close() }

export default scenarios
