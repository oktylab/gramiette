import { expect, it } from 'vitest'
import { usualDose } from '@/features/supplements/guide/usualDose'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'

const t = translator('en')
const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })

it('the usual dose is a range or one number, by the kg when the weight is not known', () => {
  expect(usualDose({ min: 3, max: 5, unit: 'g', per: 'day', perKg: false }, t, fmt)).toBe('3 to 5 g')
  expect(usualDose({ min: 0.1, max: 0.1, unit: 'g', per: 'day', perKg: true }, t, fmt)).toBe('0.1 g/kg')
})
