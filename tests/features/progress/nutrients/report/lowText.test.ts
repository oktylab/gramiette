import { describe, expect, it } from 'vitest'
import { lowText } from '@/features/progress/nutrients/report/lowText'
import { translator } from '@/i18n'
import { nutrientItem } from '../../../../plugins/builders/nutrientItems'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('lowText, how many nutrients are low', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those the page lists as low', () => {
    const t = translator('en')
    const low = nutrientItem({ verdict: 'low', avg: 9 })
    // low over four weeks, and this week over the reference of 10: the page has it under "Covered"
    const covered = nutrientItem({ verdict: 'low', avg: 10 })
    expect(lowText([low, covered], t)).toBe('1 is low')
    expect(lowText([low, low, covered], t)).toBe('2 are low')
    expect(lowText([covered], t)).toBeNull()
    expect(lowText([], t)).toBeNull()
  })
})
