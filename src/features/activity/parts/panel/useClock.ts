import type { Fixes } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { useApp } from '@/page/app/useApp'

// What a clock on the wall said from one place of the phone to another; one time where both are the same minute.
export function useClock({ t: times }: Fixes, startedAt: string): (from: number, to?: number) => string {
  const { t, fmt } = useApp()
  const at = (id: number): string => fmt.time(new Date(Date.parse(startedAt) + (times[id] ?? 0) * SECOND_MS))
  return (from, to = from) => {
    const [began, ended] = [at(from), at(to)]
    return began === ended ? began : t('act.part.when', { from: began, to: ended })
  }
}
