import type { EnergyDay } from '@/contracts/energy'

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
