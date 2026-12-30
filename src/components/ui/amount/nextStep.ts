import { MOST_AMOUNT } from '@/config/limits'
import { clamp } from '@/domain/numbers'

const ROUNDING = 1e-6

const PARTS = 1000

export const AMOUNT_PACE = { firstMs: 400, nextMs: 90, hurriesFrom: 16 }

export function nextStep(value: number, step: number, direction: 1 | -1, max = MOST_AMOUNT): number {
  const steps = value / step
  const next = direction > 0 ? Math.floor(steps + ROUNDING) + 1 : Math.ceil(steps - ROUNDING) - 1
  return clamp(Math.round(next * step * PARTS) / PARTS, 0, max)
}
