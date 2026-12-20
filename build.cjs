const fs=require('node:fs')
const src=require('node:module').stripTypeScriptTypes(fs.readFileSync('src/remotion/scenes/atelier.ts','utf8')).replace(/^export /gm,'')
fs.writeFileSync('livraison18/SCPT-Ateliers-18.html',fs.readFileSync('companion.html','utf8').replace('ENGINE',()=>src))
