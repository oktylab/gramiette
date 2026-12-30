import type { Correction } from '@/domain/activity'
import type { Shaped } from '@/features/activity/map/way/points/Handles'
import { bentTo, straightOver } from '@/features/activity/edit/tiles/saidOn'

interface Dots {
  /** those that were made and not moved yet: the line does not know of them */
  made: number[]
  /** those that the line was put on */
  put: number[]
}

// What a finger did to the dots, as what the person said of the way, and the dots that are only made after it.
export function shapedBy(shaped: Shaped, { made, put }: Dots): { said: Correction | null; made: number[] } {
  const { did, dot } = shaped
  const [before, after] = [dot.before?.id ?? null, dot.after?.id ?? null]
  const others = made.filter((id) => id !== dot.id)
  if (did === 'added') return { said: null, made: [...others, dot.id] }
  if (did === 'moved') return { said: bentTo({ id: dot.id, before, after }, shaped.to), made: others }
  const isOnlyMade = made.includes(dot.id) && !put.includes(dot.id)
  if (isOnlyMade || before === null || after === null) return { said: null, made: others }
  return { said: straightOver({ before, after }), made: others }
}
