import { clamp } from '@/domain/numbers'
import { MOST_AMOUNT } from '@/config/amounts'

// 0.3 / 0.1 is a hair under 3: that much is not yet a step of its own.
const ROUNDING = 1e-6
// three decimals are kept
const PARTS = 1000

// To the next round step: with steps of 10, 170 goes to 180, and so does 172.
export function nextStep(value: number, step: number, direction: 1 | -1, max = MOST_AMOUNT): number {
  const steps = value / step
  const next = direction > 0 ? Math.floor(steps + ROUNDING) + 1 : Math.ceil(steps - ROUNDING) - 1
  return clamp(Math.round(next * step * PARTS) / PARTS, 0, max)
}
