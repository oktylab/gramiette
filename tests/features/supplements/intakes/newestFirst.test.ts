import { expect, it } from 'vitest'
import { newestFirst } from '@/features/supplements/intakes/newestFirst'

it('a dose noted later stands at its own day', () => {
  const late = { date: '2026-10-10', takenAt: '2026-10-12T21:00:00.000Z' }
  const morning = { date: '2026-10-11', takenAt: '2026-10-11T08:00:00.000Z' }
  const evening = { date: '2026-10-11', takenAt: '2026-10-11T19:00:00.000Z' }
  expect(newestFirst([late, morning, evening])).toEqual([evening, morning, late])
})
