import { expect, it } from 'vitest'
import { suggest } from '@/rules/energy/suggest'
import { MAN } from '../../builders/bodies'

it('the setup: from facts to targets', () => {
  const s = suggest({ ...MAN, measured: { bodyFatPct: 25 } }, { kind: 'lose', pctPerWeek: -0.5, targetKg: 74 })
  // lean 60 kg: (370 + 21.6 × 60) × 1.5 = 2499; 0.4 kg a week: 514 less
  expect(s.burn).toBe(2499)
  expect(s.targets.energy).toBe(1990)
  expect(s.targets.saturatedFat).toBe(22)
})
