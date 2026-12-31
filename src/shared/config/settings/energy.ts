import { RESTING_FORMULAS } from '@/shared/enums/energy'
import { defineSettings, type SettingsOf } from '@/shared/utils/defineSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ENERGY = defineSettings({
  resting: { kind: 'choice', options: ['auto', ...RESTING_FORMULAS], default: 'auto', wiki: 'resting-energy' },
  proteinBasis: { kind: 'choice', options: ['lean', 'weight'], default: 'lean', wiki: 'protein' },
  proteinPerKg: {
    kind: 'auto',
    default: null,
    min: 0.8,
    max: 4.2,
    step: 0.1,
    unit: 'g/kg',
    wiki: 'protein',
  },
  fatPerKg: {
    kind: 'auto',
    default: null,
    min: 0.3,
    max: 2.5,
    step: 0.05,
    unit: 'g/kg',
    wiki: 'dietary-fat',
  },
  checkInEvery: {
    kind: 'number',
    default: 7,
    min: 0,
    max: 28,
    step: 1,
    unit: 'days',
    wiki: 'how-burn-is-estimated',
  },
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type EnergySettings = SettingsOf<typeof ENERGY.specs>
