import { LONG, NUMBER } from './DayRuler.const'

// How long the line of a minute is: the longest has a number beside it.
export function lineOf(minute: number): string {
  if (minute % NUMBER === 0) return 'l'
  return minute % LONG === 0 ? 'm' : ''
}
