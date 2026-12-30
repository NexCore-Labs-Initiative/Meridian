import {writeFileSync} from 'node:fs'
import {loadPilot,validatePilot} from './pilot-map.mjs'

const map=await loadPilot()
const result=validatePilot(map)
console.log(JSON.stringify(result,null,2))
if(process.argv.includes('--write'))
 writeFileSync(new URL('./validation-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
if(!result.ok)process.exitCode=1
