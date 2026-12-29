import { describe, expect, it as base } from 'vitest'
import { changeText } from '@/features/progress/body/changeText'
import { tapeUnits } from '@/features/progress/tapeUnits'
import type { Measurement } from '@/features/progress/data/useMeasurements'
import { translator } from '@/i18n'
import { formatOf } from '../../../plugins/builders/formats'
import { readingOf } from '../../../plugins/builders/readings'

/** `textOf(items, system)`: what is said of these measurements in English */
const it = base.extend('textOf', () => (items: Measurement[], system: 'metric' | 'imperial' = 'metric'): string => {
  const fmt = formatOf()
  return changeText(items, tapeUnits(system, fmt), translator('en'), { fmt, locale: 'en' })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('changeText, what a measurement did', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the change since the first one', ({ textOf }) => {
    expect(
      textOf([
        readingOf('waist', '2026-10-01', 90),
        readingOf('waist', '2026-10-10', 91),
        readingOf('waist', '2026-10-31', 88),
      ]),
    ).toBe('−2 cm in 30 days')
    expect(textOf([readingOf('waist', '2026-10-01', 88), readingOf('waist', '2026-10-31', 90.54)], 'imperial')).toBe(
      '+1 in in 30 days',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no change below what a tape can show', ({ textOf }) => {
    expect(textOf([readingOf('waist', '2026-10-01', 90), readingOf('waist', '2026-10-31', 90)])).toBe(
      'The same for 30 days',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the day of the only one, and nothing without any', ({ textOf }) => {
    expect(textOf([readingOf('waist', '2026-10-01', 90)])).toBe(
      formatOf().date('2026-10-01', { day: 'numeric', month: 'short' }),
    )
    expect(textOf([])).toBe('')
  })
})
