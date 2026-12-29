import { BURN } from '@/config/energy/burn'
import { CHECK_IN } from '@/config/energy/checkIn'
import { LIMITS } from '@/config/energy/limits'
import { LOGGING } from '@/config/energy/logging'
import { MACROS } from '@/config/energy/macros'
import { TISSUE } from '@/config/energy/tissue'
import { WATER } from '@/config/energy/water'
import { RESTING_FORMULAS } from '@/domain/energy'
import { defineSettings, type Values } from './define'

// Raised whenever the estimate changes meaning; stored with every check-in.
export const MODEL_VERSION = 3

// The choices behind the maths that a person makes. The numbers nobody sets are the constants below, and the formulas get
// both as one config.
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

const CONSTANTS = { ...BURN, ...LIMITS, ...MACROS, ...CHECK_IN, ...WATER, ...LOGGING, ...TISSUE }

export type EnergySettings = Values<typeof ENERGY.specs>
// A simulation or a test may try other constants; the app never does.
export type EnergyConfig = EnergySettings & typeof CONSTANTS
export const energyConfigSchema = ENERGY.schema
export const energyConfig = (stored?: Partial<EnergySettings> | null): EnergyConfig => ({
  ...ENERGY.resolve(stored),
  ...CONSTANTS,
})
export const DEFAULT_ENERGY_CONFIG = energyConfig()
