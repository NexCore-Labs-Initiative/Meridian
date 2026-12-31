import {readFileSync} from 'node:fs'
import {analyzeBias} from '../core/bias.mjs'

// Never echo file paths, survey notes, timestamps, coordinates or parse errors.
try{
 const files=process.argv.slice(2)
 if(!files.length||files.length>2)throw Error()
 const report=analyzeBias(...files.map(path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))))
 console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?Number(v.toFixed(2)):v,2))
}catch{
 console.error('Expected current survey JSON and optional older survey with matching reference points. Check format, order and usable fixes.')
 process.exitCode=1
}
