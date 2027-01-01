import { MOST_AMOUNT } from '@/shared/config/foods/limits'
import { clamp, thousandths } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiNextStep(value: number, step: number, direction: 1 | -1, max = MOST_AMOUNT): number {
  const steps = value / step
  const next = direction > 0 ? Math.floor(steps + 1e-6) + 1 : Math.ceil(steps - 1e-6) - 1
  return clamp(thousandths(next * step), 0, max)
}
