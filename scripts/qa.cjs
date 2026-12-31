const {spawnSync}=require('node:child_process')
const {readdirSync}=require('node:fs')
process.chdir(require('node:path').join(__dirname,'..'))
function run(...args){
 console.log('Running node',...args)
 const result=spawnSync(process.execPath,args,{stdio:'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)process.exitCode=1
}
const suite=process.argv[2]||'all'
if(!['all','core','browser'].includes(suite))throw Error('Expected core or browser')
if(suite!=='browser'){
 run('--test',...readdirSync('core').filter(f=>f.endsWith('.test.mjs')).map(f=>'core/'+f))
 for(const name of ['map-gestures','routing','navigation'])run('tests/'+name+'.cjs')
 for(const file of readdirSync('core').filter(f=>f.endsWith('benchmark.mjs')||f==='validate-pilot.mjs'))run('core/'+file)
 run('core/lab.mjs','--campus')
 run('core/lab.mjs','--campus','--holdout')
}
if(suite!=='core'){
 for(const name of ['location','gestures','resume'])run('tests/'+name+'.cjs')
 for(const name of ['test','live.test','ocr.test','viewport.test','privacy.test','calibrate.test','offline.test'])run('Science/'+name+'.cjs')
}
