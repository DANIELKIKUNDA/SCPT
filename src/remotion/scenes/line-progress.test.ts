import { it, expect } from 'vitest'
import { lineProgress } from './line-progress'
import { transitionStyle } from '../animations/transitions'

const timing = { fps: 30, durationInFrames: 300, frame: 12 }
it('révèle chaque ligne sans déplacer les précédentes', () => {
  expect(lineProgress(timing, 0, 3, 300)).toBe(1)
  expect(lineProgress(timing, 1, 3, 300)).toBe(0)
  expect(lineProgress({ ...timing, frame: 100 }, 2, 3, 300)).toBe(1)
})
it('préserve un temps de lecture sur une scène courte', () => {
  expect(lineProgress({ ...timing, durationInFrames: 24 }, 6, 7, 2000)).toBe(1)
  expect(lineProgress({ ...timing, durationInFrames: 5, frame: 0 }, 2, 3, 300)).toBe(1)
})
it('respecte le mode sans animation', () => {
  expect(transitionStyle({ ...timing, frame: 0, transition: {type: 'progressive', durationMs: 300}, reduceMotion: true })).toEqual({ opacity: 1, transform: 'none' })
})
