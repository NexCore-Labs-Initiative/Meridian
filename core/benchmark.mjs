// Read the running pilot's graph without loading any user data or starting sensors.

import assert from 'node:assert/strict'
import {simulate, evaluate} from './simulate.mjs'
import {fromSketch} from './position.mjs'
import scenarios from './pilot.mjs'
const routes = scenarios.routes.map(r=>r.points.map(p=>fromSketch(p,scenarios.calibration)))
const faults = {12:{dx:80},14:{accuracy:55},17:{delayMs:3000}}
for (let i=20;i<45;i++) faults[i]={drop:true}
const profiles = [
  ['Standing', {pauseMs:60000}, true],
  ['Clean walk', {noise:0}],
  ['Noisy walk', {}],
  ['Disrupted walk', {events:faults,arrivalMs:30000}]
]
const report = []
for (const [scenario, options, standing] of profiles) {
  function* runs(){
    for (const points of routes) for(let seed=1;seed<=10;seed++){
      // Each walk gets its own tracker, clock and random sequence.
      yield evaluate(simulate(standing ? [points[0]] : points, {...options,seed}))
    }
  }
  const rows = [...runs()]
  const sum = key=>rows.reduce((n,r)=>n+r[key],0)
  const rms = key=>Math.sqrt(rows.reduce((n,r)=>n+r[key]**2*r.compared,0)/sum('compared'))
  assert.ok(rows.length && sum('compared') && Number.isFinite(rms('processedRMSE')))
  if (scenario==='Clean walk') assert.equal(rms('processedRMSE'),0)
  if (scenario==='Noisy walk'||standing) assert.ok(rms('processedRMSE')<rms('rawRMSE'))
  if (scenario==='Disrupted walk') assert.ok(rows.every(r=>r.rejected.jump && r.rejected.weak && r.rejected.order && r.stale))
  report.push({scenario,runs:rows.length,paired:sum('compared'),missing:sum('missing'),stale:sum('stale'),
    rawMetres:rms('rawRMSE').toFixed(2),filteredMetres:rms('processedRMSE').toFixed(2)})
}
console.log('Synthetic positions only. Errors are RMS metres, not measured campus accuracy.')
console.table(report)
