// What the tests of the check-in's advice share.
import { it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { type Advice, advise, type Situation } from '@/rules/energy/advice'
import type { ModelResult } from '@/rules/energy/model'
import { MEASURED_MAN } from '../builders/bodies'
import { paceOf } from '../builders/energy'

/**
 * `ask(estimate, current, more)`: the check-in of a man of 80 kg after 60 days, on `current` kcal, with an estimate that
 * says he loses 0.4 kg a week; `short`: a burn of 1800, for which 0.4 kg a week would mean 1286, the share limit 1260 and
 * the floor for men 1500
 */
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
