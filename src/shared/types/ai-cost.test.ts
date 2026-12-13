import { describe, expect, it } from 'vitest'
import { estimateAiCost } from './ai-cost'
describe('Estimation indicative des tokens déclarés', () => {
  const usage = {inputTokens: 1000, outputTokens: 500}
  it('utilise exclusivement les tarifs saisis', () => expect(estimateAiCost(usage,'2','4')).toBeCloseTo(0.004))
  it('ne présume pas la gratuité', () => { expect(estimateAiCost(usage,'','0')).toBeNull(); expect(estimateAiCost(usage,'0','0')).toBe(0) })
  it.each(['-1','NaN','Infinity','1e6','100001','1,5'])('refuse %s', value => expect(estimateAiCost(usage,value,'1')).toBeNull())
})
