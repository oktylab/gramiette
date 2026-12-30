import { activities, type Activity } from '@/contracts/activities'
import type { Correction } from '@/domain/activity'
import { ask } from '@/page/api/ask'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'
import { NONE } from './useCorrections.const'

export interface Corrections {
  all: Correction[]
  /** each is a tap, and shows before it is saved */
  add: (correction: Correction) => void
  undo: () => void
}

// What the person said over the places of the phone. The last one can always be taken back, also days later.
export function useCorrections(id: string, item: Activity | null): Corrections {
  const change = useChange()
  const [all, tap] = useAtOnce(item?.corrections ?? NONE)
  const save = (corrections: Correction[]): void =>
    tap(corrections, 'corrections', () =>
      change({
        changed: activities,
        work: () => ask(activities.correct, { params: { id }, body: { corrections } }),
      }),
    )
  return { all, add: (correction) => save([...all, correction]), undo: () => save(all.slice(0, -1)) }
}
