import type { ReadyEnergy } from '@/contracts/energy'
import type { App } from '@/page/app/useApp'
import type { Fmt } from '@/page/format/format'
import { arrivalDay } from './arrivalDay'

type Words = Pick<App, 't' | 'fmt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where a plan with a goal weight ends: the day it gets there, or why it never does.
export function wayEnd(
  { date, stop }: Pick<ReadyEnergy['forecast'], 'date' | 'stop'>,
  today: string,
  { t, fmt }: Words,
): string {
  if (date) return t('goal.around', { date: arrivalDay(date, today, fmt) })
  return stop ? t('goal.stops', { v: fmt.weight(stop.kg) }) : t('goal.long')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two digits, because the paces of a gain differ by less than 0.1 kg.
export function smallWeight(kg: number, fmt: Fmt): string {
  return `${fmt.num(fmt.weightValue(kg), 2)} ${fmt.weightUnit}`
}
