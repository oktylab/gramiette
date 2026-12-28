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
  floorMale: {
    kind: 'number',
    default: 1500,
    min: 800,
    max: 2500,
    step: 50,
    unit: 'kcal',
    wiki: 'pace-of-loss',
  },
  floorFemale: {
    kind: 'number',
    default: 1200,
    min: 800,
    max: 2200,
    step: 50,
    unit: 'kcal',
    wiki: 'pace-of-loss',
  },
  maxDeficit: {
    kind: 'number',
    default: 0.3,
    min: 0.1,
    max: 0.5,
    step: 0.01,
    unit: '%',
    show: 100,
    wiki: 'pace-of-loss',
  },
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
  onChange: { kind: 'choice', options: ['formula', 'carbs', 'scale'], default: 'formula' },
  checkInEvery: {
    kind: 'number',
    default: 7,
    min: 0,
    max: 28,
    step: 1,
    unit: 'days',
    wiki: 'how-burn-is-estimated',
  },
  holdEarly: { kind: 'toggle', default: true, wiki: 'water-weight' },
  /** say so when the burn that comes out of the log is lower than is believable for this body */
  logCheck: { kind: 'toggle', default: true, wiki: 'logging-accuracy' },
  useWaist: { kind: 'toggle', default: true, wiki: 'water-weight' },
  /** an unmarked day under this share of the usual day (median of 14) is asked about; 0 = never ask */
  lowDayShare: {
    kind: 'number',
    default: 0.7,
    min: 0,
    max: 0.9,
    step: 0.05,
    unit: '%',
    show: 100,
    wiki: 'logging-accuracy',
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
