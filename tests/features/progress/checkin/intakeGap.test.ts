import { describe, expect, it } from 'vitest'
import { addDays } from '@/domain/days'
import { intakeGap } from '@/features/progress/checkin/intakeGap'
import { energyDay } from '../../../builders/energyDays'
import { historyDay } from '../../../builders/historyDays'

const TODAY = '2026-10-20'
const WINDOW = 28

// So many days up to yesterday, each with this much eaten against a target of 2000.
function gap(intakes: (number | null)[], target: number | null = 2000): number | null {
  const dates = intakes.map((_, i) => addDays(TODAY, i - intakes.length))
  const points = dates.map((date, i) => energyDay({ date, intake: intakes[i] ?? null }))
  const days = dates.map((date) => historyDay({ date, targets: target === null ? null : { energy: target } }))
  return intakeGap({ today: TODAY, points }, days, WINDOW)
}

describe('eating beside the target', () => {
  it('is said above a tenth of it, rounded to 10', () => {
    expect(gap([2200, 2200, 2200, 2200, 2200])).toBeNull()
    expect(gap([2214, 2214, 2214, 2214, 2214])).toBe(210)
    expect(gap([1700, 1700, 1700, 1700, 1700])).toBe(-300)
  })

  it('takes five days with a number and a target', () => {
    expect(gap([2500, 2500, 2500, 2500])).toBeNull()
    expect(gap([2500, 2500, 2500, 2500, null])).toBeNull()
    expect(gap([2500, 2500, 2500, 2500, 2500], null)).toBeNull()
  })

  it('does not look further back than the model', () => {
    const old = Array.from({ length: 5 }, () => 3000)
    const recent = Array.from({ length: WINDOW }, () => 2000)
    expect(gap([...old, ...recent])).toBeNull()
  })
})
