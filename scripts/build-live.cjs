// Commit the browser build so Pages and standalone file:// use the same engines.
const fs=require('node:fs')
const file='Science/live.js'
const {outputFiles}=require('esbuild').buildSync({
 entryPoints:['core/live.mjs'],bundle:true,format:'iife',globalName:'MeridianLive',
 target:'es2022',write:false,charset:'utf8',minify:true,
 banner:{js:'// Generated from core/live.mjs by scripts/build-live.cjs with esbuild 0.25.12.'}
})
const source=outputFiles[0].text
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')!==source)throw Error('Rebuild Science/live.js')
}else fs.writeFileSync(file,source)
