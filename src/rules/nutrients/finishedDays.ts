import { addDays } from '@/domain/days'
import { countedDays, type EatenDay, type SaidDay } from '@/rules/days/countedDays'
import { lowDays } from '@/rules/energy/lowDays'

// The days before a range that tell what is usual on its first day.
const RUN_UP = 14

export interface Range {
  from: string
  to: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withRunUp({ from, to }: Range): Range {
  return { from: addDays(from, -RUN_UP), to }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The days that tell what was really eaten: the person said so, or the day is over, every entry has its calories and it
// does not look half logged. The energy model counts such a low day with doubt; here it stays out until the person
// answers, or a forgotten dinner would read as a shortage.
export function finishedDays(
  { eaten, said }: { eaten: EatenDay[]; said: SaidDay[] },
  { from, today }: { from: string; today: string },
  lowDayShare: number,
  targetOn: (date: string) => number | undefined,
): Set<string> {
  const { counted, unsaid } = countedDays(eaten, said, today)
  const low = new Set(lowDays(counted, unsaid, lowDayShare, targetOn).map(({ date }) => date))
  return new Set([...counted.keys()].filter((date) => date >= from && !low.has(date)))
}
