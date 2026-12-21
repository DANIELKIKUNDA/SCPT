import {bundle} from '@remotion/bundler'
import {openBrowser,selectComposition,renderStill} from '@remotion/renderer'
import {guide,marker,preset,topics} from './src/remotion/scenes/atelier.ts'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const serveUrl=await bundle({entryPoint:path.resolve('src/remotion/index.ts')})
const browserExecutable='/usr/bin/google-chrome'
const puppeteerInstance=await openBrowser('chrome',{browserExecutable})
fs.mkdirSync('frames')
try{
 const scenes=topics.map((t,i)=>{
   const l=preset(i),partMs=guide(l).map((_,j)=>1000+j*500)
   return {id:'a'+i,ordre:i+1,type:'texte',titre:t[0],texteAffiche:marker+JSON.stringify({...l,partMs,look:{heading:t[0],brand:'VOLCANO TECH',question:'',accent:'iris',cinema:true}}),dureeMs:partMs.reduce((a,b)=>a+b,0),composition:{layout:'centered',backgroundColor:'#081828'},transition:{type:'none',durationMs:0},media:null}
 })
 for(const [format,width,height] of [['HORIZONTAL_16_9',1280,720],['VERTICAL_9_16',720,1280],['CARRE_1_1',900,900]]){
  const inputProps={scenes,themeId:'dark',reduceMotion:false,subtitles:[],showSafeZone:false,declination:{id:null,format,resolution:{width,height},langue:'fr',profilExport:'MVP_PREMIUM',safeZone:{left:48,right:48,top:48,bottom:48},overrides:[]}}
  const opts={serveUrl,inputProps,puppeteerInstance,browserExecutable}
  const composition=await selectComposition({...opts,id:'SCPTProject'})
  assert.equal(composition.width,width)
  let frame=0
  for(const [i,scene] of scenes.entries()){
   const total=scene.dureeMs*.03
   const output='frames/'+format+'-'+i+'.png'
   await renderStill({...opts,composition,frame:frame+Math.floor(total*(i<3?.93:.49)),output,imageFormat:'png'})
   const {data,info}=await sharp(output).removeAlpha().raw().toBuffer({resolveWithObject:true})
   assert.equal(info.width,width)
   assert.equal(info.height,height)
   let count=0
   for(let j=0;j<data.length;j+=3)if(data[j+1]>175&&data[j+2]>125)count++
   assert.ok(count>300,'Frame missing '+output)
   frame+=total
  }
  assert.equal(frame,composition.durationInFrames)
  console.log('PASS FRAMES',format,scenes.length)
 }
}finally{await puppeteerInstance.close({silent:true})}
