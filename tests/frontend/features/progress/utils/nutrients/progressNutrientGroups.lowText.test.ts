import { describe, expect, it } from 'vitest'
import { lowText } from '@/frontend/features/progress/utils/nutrients/progressNutrientGroups'
import { translator } from '@/shared/i18n/language/translator'
import { nutrientItem } from '../../../../../plugins/builders/nutrientItems'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('lowText, how many nutrients are low', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those the page lists as low', () => {
    const t = translator('en')
    const low = nutrientItem({ verdict: 'low', avg: 9 })
    const covered = nutrientItem({ verdict: 'low', avg: 10 })
    expect(lowText([low, covered], t)).toBe('1 is low')
    expect(lowText([low, low, covered], t)).toBe('2 are low')
    expect(lowText([covered], t)).toBeNull()
    expect(lowText([], t)).toBeNull()
  })
})
