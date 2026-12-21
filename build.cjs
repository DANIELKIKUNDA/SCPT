const fs=require('fs')
const src=require('node:module').stripTypeScriptTypes(fs.readFileSync('src/remotion/scenes/atelier.ts','utf8')).replace(/^export /gm,'')
fs.writeFileSync('SCPT-Sciences-18-3.html',fs.readFileSync('classe.html','utf8').replace('ENGINE',()=>src))
