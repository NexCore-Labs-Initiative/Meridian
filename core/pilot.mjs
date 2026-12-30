import routesFrom from '../assets/routing.js'
import {loadPilot,validatePilot} from './pilot-map.mjs'

const map=await loadPilot()
const validation=validatePilot(map)
if(!validation.ok)throw Error('Invalid pilot map: '+JSON.stringify(validation.errors))
const routes=[]
for(const door of map.places.filter(p=>p.type==='door')){
 const routeTo=routesFrom({points:new Map(Object.entries(map.points)),edges:map.edges},door.node)
 for(const zone of Object.keys(map.labGroups)){
  const route=routeTo(map.places.find(p=>p.code===zone).node)
  if(!route)throw Error('Unreachable: '+door.code+' to '+zone)
  routes.push({name:door.code+' to '+zone,nodes:route.nodes,edges:route.links.map(e=>e.name),
   points:route.nodes.map(k=>map.points[k])})
 }
}
export default {...map,routes,validation}
