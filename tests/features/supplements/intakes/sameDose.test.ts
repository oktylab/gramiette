import { describe, expect, it } from 'vitest'
import { sameDose } from '@/features/supplements/intakes/sameDose'

const NOW = '2026-12-09T23:00:00.000Z'
const TODAY = '2026-12-09'
const intake = { supplementId: 'magnesium', servings: 1.5, countsTowardTotals: false }

const line = (...taken: boolean[]): Parameters<typeof sameDose>[2][number] => ({
  supplementId: 'magnesium',
  today: {
    intakeCount: taken.filter(Boolean).length,
    doses: taken.map((isTaken, i) => ({ time: `${i + 10}:00`, servings: 1, taken: isTaken })),
  },
})

describe('the same dose again', () => {
  it('is logged now, on the day that is shown, as much and as counted as before', () => {
    expect(sameDose(intake, TODAY, [], NOW)).toEqual({
      supplementId: 'magnesium',
      servings: 1.5,
      date: TODAY,
      takenAt: NOW,
      scheduledTime: null,
      countsTowardTotals: false,
    })
  })

  it('is the next open dose of the day', () => {
    expect(sameDose(intake, TODAY, [line(true, false, false)], NOW)?.scheduledTime).toBe('11:00')
  })

  it('stands beside the plan when every dose is taken', () => {
    expect(sameDose(intake, TODAY, [line(true, true)], NOW)?.scheduledTime).toBeNull()
  })

  it('cannot be logged of a product that was deleted', () => {
    expect(sameDose({ ...intake, supplementId: null }, TODAY, [], NOW)).toBeNull()
  })
})
