import { useApp } from '@/page/app/useApp'
import { momentOf } from './momentOf'
import type { SavedWay } from './useParts'

// What a clock on the wall said from one place of the phone to another; one time where both are the same minute.
export function useClock(way: Pick<SavedWay, 'recordedAt' | 'moments'>): (from: number, to?: number) => string {
  const { t, fmt } = useApp()
  const at = (id: number): string => fmt.time(momentOf(way, id))
  return (from, to = from) => {
    const [began, ended] = [at(from), at(to)]
    return began === ended ? began : t('act.edit.when', { from: began, to: ended })
  }
}
