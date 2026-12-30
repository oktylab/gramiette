import type { Fixes } from '@/domain/activity'
import { NOT_SAID, type Said } from './saidOf'

// The first and the last place there is: the phone's own, or those of a part that somebody added before or after them.
export function endsOf({ t, room = 0 }: Pick<Fixes, 't' | 'room'>, { is }: Pick<Said, 'is'>): [number, number] {
  const isThere = (what: Said['is'][number], i: number): boolean =>
    (i >= room && i < t.length - room) || (what !== NOT_SAID && what !== 'break')
  return [is.findIndex(isThere), is.findLastIndex(isThere)]
}
