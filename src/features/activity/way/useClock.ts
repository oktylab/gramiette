import { useApp } from '@/page/app/useApp'
import { momentOf } from './momentOf'
import type { SavedWay } from './useSavedWay'

export function useClock(way: Pick<SavedWay, 'recordedAt' | 'moments'>): (from: number, to?: number) => string {
  const { t, fmt } = useApp()
  const at = (id: number): string => fmt.time(momentOf(way, id))
  return (from, to = from) => {
    const [began, ended] = [at(from), at(to)]
    return began === ended ? began : t('act.edit.when', { from: began, to: ended })
  }
}
