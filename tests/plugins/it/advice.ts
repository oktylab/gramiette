import { it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import type { ModelResult } from '@/rules/energy/estimate/model'
import { type Advice, advise, type Situation } from '@/rules/energy/plan/advice'
import { MEASURED_MAN } from '../builders/bodies'
import { paceOf } from '../builders/energy'

export const it = base
  .extend(
    'ask',
    () =>
      (estimate: Partial<ModelResult>, current: number, more: Partial<Situation> = {}): Advice =>
        advise({
          model: {
            points: [],
            burn: 2480,
            burnSd: 120,
            maintenance: 2600,
            certainty: 0.7,
            tissueKg: 80,
            trendKg: 79.6,
            waterKg: -0.4,
            hiddenKg: 0,
            hiddenSd: 0.4,
            hiddenSure: false,
            trendKgPerWeek: -0.4,
            waterSd: 0.5,
            kgPerWeek: -0.4,
            kgPerWeekSd: 0.1,
            scaleKgPerWeek: -0.4,
            basis: { days: 21, loggedDays: 19, weighIns: 18, waists: 0, meanIntake: 2100 },
            ...estimate,
          },
          pace: paceOf(),
          body: MEASURED_MAN,
          current,
          phaseDays: 60,
          cfg: C,
          ...more,
        }),
  )
  .extend('short', { burn: 1700, maintenance: 1800, burnSd: 150 })
