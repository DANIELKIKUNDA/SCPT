// @vitest-environment node
import {describe,it,expect} from 'vitest'
import {economy} from './eco'
import {checkBudget} from './render-budget'
import {frameRanges} from './render-checkpoints'
import {compatibleVideo} from '../final-export/final-export-input-builder'
import type {MediaStreamInfo} from '../../application/ports/inspection-media.port'

describe('Profil automatique pour un ordinateur de 8 Go',()=>{
 it('sélectionne le bon profil même avec une mémoire réservée au circuit vidéo',()=>{
  expect(economy(7.5*1024**3,'0').compact).toBe(true)
  expect(economy(8*1024**3,'0').seconds).toBe(10)
  expect(economy(16*1024**3,'0').seconds).toBe(20)
  expect(economy(16*1024**3,'1').compact).toBe(true)
 })
 it('réserve davantage de mémoire physique au système',()=>{
  expect(checkBudget(850,1200,384,960)).toBe('memory')
  expect(checkBudget(960,1200,384,960)).toBe('ok')
 })
 it('conserve chaque image lors du découpage par dix secondes',()=>{
  const parts=frameRanges(11676,30,10)
  expect(parts).toHaveLength(39)
  expect(parts[0]).toEqual([0,299])
  expect(parts.at(-1)).toEqual([11400,11675])
  expect(parts.every(([a,b],i)=>a===(i?parts[i-1][1]+1:0)&&b-a<300)).toBe(true)
 })
 it('réserve la copie aux sources compatibles',()=>{
  const stream={codecType:'video',codecName:'h264',pixelFormat:'yuv420p',fps:30} as MediaStreamInfo
  expect(compatibleVideo(stream)).toBe(true)
  expect(compatibleVideo({...stream,fps:24})).toBe(false)
  expect(compatibleVideo({...stream,pixelFormat:'yuv444p'})).toBe(false)
  expect(compatibleVideo({...stream,codecName:'hevc'})).toBe(false)
 })
})
