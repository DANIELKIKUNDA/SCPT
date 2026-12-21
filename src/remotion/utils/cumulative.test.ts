import {it,expect} from 'vitest'
import {buildTimeline} from './timeline'
import type {PreviewScene} from '../types/preview-types'
 it('conserve des repères absolus sur des durées fractionnaires',()=>{
   const items=Array.from({length:300},(_,ordre)=>({ordre,dureeMs:1016} as PreviewScene))
   const timeline=buildTimeline(items)
   expect(timeline.totalFrames).toBe(9144)
   for(const [i,s] of timeline.scenes.entries())expect(Math.abs(s.from-i*1.016*30)).toBeLessThanOrEqual(.500001)
 })
