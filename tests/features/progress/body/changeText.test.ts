import { describe, expect, it } from 'vitest'
import { changeText } from '@/features/progress/body/changeText'
import { tapeUnits } from '@/features/progress/tapeUnits'
import type { Measurement } from '@/features/progress/useMeasurements'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'

const t = translator('en')
const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
const waist = (date: string, value: number): Measurement => ({
  id: date,
  date,
  kind: 'waist',
  value,
  note: null,
  source: 'typed',
  sourceApp: null,
})
const text = (items: Measurement[], system: 'metric' | 'imperial' = 'metric'): string =>
  changeText(items, tapeUnits(system, fmt), t, { fmt, locale: 'en' })

describe('what a measurement did', () => {
  it('is the change since the first one', () => {
    expect(text([waist('2026-10-01', 90), waist('2026-10-10', 91), waist('2026-10-31', 88)])).toBe('−2 cm in 30 days')
    expect(text([waist('2026-10-01', 88), waist('2026-10-31', 90.54)], 'imperial')).toBe('+1 in in 30 days')
  })

  it('is no change below what a tape can show', () => {
    expect(text([waist('2026-10-01', 90), waist('2026-10-31', 90)])).toBe('The same for 30 days')
  })

  it('is the day of the only one, and nothing without any', () => {
    expect(text([waist('2026-10-01', 90)])).toBe(fmt.date('2026-10-01', { day: 'numeric', month: 'short' }))
    expect(text([])).toBe('')
  })
})
