import {build} from 'esbuild'
import fs from 'node:fs'
const app=await build({entryPoints:['app.js'],bundle:true,minify:true,write:false,loader:{'.glb':'dataurl','.jpg':'dataurl','.mp3':'dataurl'}})
fs.writeFileSync('index.html',fs.readFileSync('page.html','utf8').replace('/*APP*/',()=>app.outputFiles[0].text.replaceAll('</script','<\\/script')))
