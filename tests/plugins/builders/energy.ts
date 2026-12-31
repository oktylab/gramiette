import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import type { CheckIn } from '@/shared/schemas/energy/checkIns'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { Goal } from '@/shared/schemas/energy/goals'
import type { PaceNow } from '@/shared/calculations/energy/pace'
import { TODAY } from '../clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const goalOf = (over: Partial<Goal> = {}): Goal => ({
  id: '00000000-0000-4000-8000-000000000001',
  userId: '00000000-0000-4000-8000-000000000001',
  kind: 'lose',
  pctPerWeek: -0.75,
  startKg: 72,
  targetKg: 60,
  taper: true,
  pace: null,
  ...NO_OWN_PACE,
  startedOn: '2026-12-01',
  endedOn: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  ...over,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const paceOf = (over: Partial<PaceNow> = {}): PaceNow => ({
  kgPerWeek: -0.4,
  reached: false,
  ease: 1,
  block: null,
  isOwn: false,
  kcalPerDay: null,
  ...over,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const checkInOf = (over: Partial<CheckIn> = {}): CheckIn => ({
  id: '00000000-0000-4000-8000-000000000001',
  date: TODAY,
  modelVersion: 2,
  expenditure: 2150,
  expenditureSd: 100,
  tissueKg: 70,
  waterKg: 0,
  kgPerWeek: -0.5,
  verdict: 'onTrack',
  previous: targetsOf(),
  proposed: targetsOf(),
  applied: targetsOf(),
  basis: {},
  status: 'accepted',
  ...over,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const energyOf = (over: Partial<ReadyEnergy> = {}): ReadyEnergy => ({
  ready: true,
  today: TODAY,
  missing: [],
  goal: goalOf(),
  current: targetsOf(),
  last: null,
  phaseDays: 27,
  due: false,
  burn: {
    kcal: 2150,
    maintenance: 2150,
    sd: 100,
    doubt: 100,
    guess: 2150,
    resting: {
      kcal: 1400,
      formula: 'mifflin',
      terms: [
        { of: 'weightKg', factor: 10, value: 70 },
        { of: 'heightCm', factor: 6.25, value: 165 },
        { of: 'age', factor: -5, value: 34 },
      ],
      plus: -161,
    },
    pal: 1.5,
    training: 0,
    recorded: null,
    certainty: 0.5,
    guessShare: 0.5,
  },
  body: {
    scaleKg: 70,
    scaleDate: TODAY,
    trendKg: 70,
    tissueKg: 70,
    waterKg: 0,
    hiddenKg: 0,
    hiddenSure: false,
    waterSd: 0.5,
    fat: { pct: 33, source: 'bmi', sd: 5 },
    fatKg: 23,
    leanKg: 47,
  },
  rate: { trendKgPerWeek: -0.5, kgPerWeek: -0.5, sd: 0.1, scaleKgPerWeek: -0.5, wanted: -0.5 },
  pace: { kgPerWeek: -0.5, reached: false, ease: 1, block: null },
  advice: {
    verdict: 'onTrack',
    energy: 1900,
    because: 'plan',
    held: 0,
    plan: { kcal: 1900, target: 1900, asked: 1900, limit: null, kgPerWeek: -0.5, warnings: [] },
    trust: 0.5,
    notes: [],
  },
  proposed: targetsOf(),
  planned: targetsOf(),
  ruled: {
    targets: targetsOf(),
    reasons: {
      weightKg: 70,
      protein: { by: 'rate', perKg: 2, kg: 55, basis: 'lean', trains: false, extra: 0 },
      fat: { by: 'rate', perKg: 0.8, kg: 70 },
      fibre: { by: 'energy' },
      water: { by: 'weight', perKg: 30, kg: 70, training: 0, extra: 0 },
    },
  },
  basis: { days: 27, loggedDays: 27, weighIns: 27, waists: 0, meanIntake: 1900 },
  lowDays: [],
  needs: { loggedDays: 0, weighIns: 0 },
  forecast: { date: null, stop: null, days: [], asNow: null },
  points: [],
  ...over,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const targetsOf = (): { energy: number; protein: number; carbohydrate: number; fat: number } => ({
  energy: 1900,
  protein: 110,
  carbohydrate: 215,
  fat: 65,
})
