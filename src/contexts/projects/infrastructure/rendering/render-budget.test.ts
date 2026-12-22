// @vitest-environment node
import {describe,it,expect} from 'vitest'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import type {RenderEngineRequest} from '../../application/ports/moteur-rendu.port'
import {digestImage,propsForRange,cacheBudget,checkBudget,transient,waitForBudget} from './render-budget'
import {productionLane} from '../../../../main/production-lane'

describe('Phase 19',()=>{
 it('limite les caches sur une machine de 8 Gio',()=>{
  expect(cacheBudget(8*1024**3)).toBe(48*1024**2)
  expect(cacheBudget(16*1024**3)).toBe(128*1024**2)
 })
 it('donne la priorité au manque de place',()=>{
  expect(checkBudget(100,20,400)).toBe('disk')
  expect(checkBudget(639,800,400)).toBe('memory')
  expect(checkBudget(640,800,400)).toBe('ok')
 })
 it('arrête le contrôle si la tâche est annulée',async()=>{
  const controller=new AbortController()
  controller.abort()
  await expect(waitForBudget(tmpdir(),controller.signal,undefined)).rejects.toThrow()
 })
 it('ne relance que les erreurs du navigateur',()=>{
  expect(transient('Error: Target closed')).toBe(true)
  expect(transient('ENOSPC')).toBe(false)
  expect(transient('RENDER_CANCELLED')).toBe(false)
 })
 it('sérialise deux productions',async()=>{
  const order:number[]=[]
  await Promise.all([productionLane.add(async()=>{order.push(1);await Promise.resolve();order.push(2)}),productionLane.add(async()=>{order.push(3)})])
  expect(order).toEqual([1,2,3])
 })
 it('charge uniquement les images du bloc et vérifie les changements de fichier',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'scpt-images-'))
  try{
   const path=join(dir,'image.png')
   await writeFile(path,'a')
   const digest=await digestImage(path)
   const request={inputProps:{scenes:['a','b'].map((id,ordre)=>({ordre,dureeMs:20000,media:{id,mimeType:'image/png',previewUrl:null}}))},
    images:new Map([['a',{path,digest}],['b',{path:join(dir,'absente'),digest}]])} as unknown as RenderEngineRequest
   const signal=new AbortController().signal
   const output=await propsForRange(request,[0,599],30,signal)
   expect(output.scenes[0].media?.previewUrl).toBe('data:image/png;base64,YQ==')
   expect(output.scenes[1].media?.previewUrl).toBeNull()
   expect(request.inputProps.scenes[0].media?.previewUrl).toBeNull()
   expect(JSON.stringify(output)).not.toContain(dir)
   await expect(propsForRange(request,[600,1199],30,signal)).rejects.toThrow()
   await writeFile(path,'b')
   await expect(propsForRange(request,[0,599],30,signal)).rejects.toThrow('RENDER_IMAGE_CHANGED')
  }finally{await rm(dir,{recursive:true,force:true})}
 })
})
