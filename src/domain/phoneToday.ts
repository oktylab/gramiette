import { addDays } from './days'

// The phone says which day it is there, the engine knows only UTC. No clock is further from UTC than the day before or
// the day after, also with a day that starts some hours after midnight, so any other date is a mistake.
export function phoneToday(said: string | null | undefined, now = new Date()): string {
  const utc = now.toISOString().slice(0, 10)
  const possible = [utc, addDays(utc, 1), addDays(utc, -1)]
  return possible.find((date) => date === said) ?? utc
}
