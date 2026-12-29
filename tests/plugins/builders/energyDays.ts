import type { EnergyDay } from '@/contracts/energy'
import type { EatenDay, SaidDay } from '@/rules/days/countedDays'

export function energyDay(facts: Partial<EnergyDay> = {}): EnergyDay {
  return {
    date: '2026-10-12',
    scaleKg: 80,
    tissueKg: 80,
    trendKg: 80,
    trendSd: 0.3,
    sd: 0.3,
    waterKg: 0,
    burn: 2500,
    burnDoubt: 100,
    intake: 2000,
    tagged: false,
    low: false,
    ...facts,
  }
}

// What the diary holds of a day; `unknown` is the entries that do not state their energy.
export const eatenOn = (date: string, kcal: number, unknown = 0): EatenDay => ({ date, kcal, unknown })

// What the person said about a day.
export const saidOn = (date: string, info: Partial<SaidDay>): SaidDay => ({
  date,
  status: null,
  tags: [],
  note: null,
  ...info,
})
