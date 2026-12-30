import { useState } from 'react'
import type { Correction } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Corrections } from '@/features/activity/parts/useCorrections'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'
import { isLeft } from './isLeft'
import { movedTo } from './tiles/movedTo'
import { ownOf } from './tiles/addedOn'
import { bordersOf } from './tiles/tilesOf'
import { NOTHING } from './useSteps.const'

export interface Look {
  /** where one tile ends and the next begins, by the numbers of the places */
  borders: number[]
  chosen: Stretch | null
  /** dots that were made on the line and not moved yet */
  made: number[]
}

interface Step extends Look {
  /** null where only the tiles or the dots were others */
  said: Correction | null
}

export interface Change {
  /** null where only the tiles or the dots are others */
  said: Correction | null
  /** how the chosen tile was cut out until now, and how it is from now on */
  before: Stretch
  ends: Stretch
  made?: number[]
}

interface Steps extends Look {
  begin: (look: Look) => void
  mark: (chosen: Stretch) => void
  change: (change: Change) => void
  /** null while there is nothing to take back */
  takeBack: (() => void) | null
}

// How the way is cut into tiles, one step after the other: each is saved at once, and can be taken back with the tiles as they
// were. So can what was corrected on another day.
export function useSteps(way: SavedWay | null, { all, add, undo }: Corrections): Steps {
  const { t } = useApp()
  const [{ borders, chosen, made }, setLook] = useState<Look>(NOTHING)
  const [steps, setSteps] = useState<Step[]>([])

  function change({ said, before, ends, made: next = made }: Change): void {
    if (way && said && !isLeft(way.fixes, [...all, said])) {
      haptic('failed')
      toast(t('act.edit.nothing'), { bad: true })
      return
    }
    haptic('done')
    setSteps([...steps, { borders, chosen, made, said }])
    setLook({ borders: movedTo(borders, before, ends), chosen: ends, made: next })
    if (said) add(said)
  }
  function takeBack(): void {
    const [step, said] = [steps.at(-1), all.at(-1)]
    haptic('done')
    setSteps(steps.slice(0, -1))
    if (step) setLook(step)
    else if (said && way) {
      const before = all.slice(0, -1)
      const read = partsOf(way.fixes, wayOf(way.fixes, before), before)
      setLook({ borders: bordersOf(read, ownOf(way.fixes)), chosen: { from: said.from, to: said.to }, made: [] })
    }
    if (!step || step.said) undo()
  }

  return {
    borders,
    chosen,
    made,
    begin: (look) => {
      setSteps([])
      setLook(look)
    },
    mark: (next) => setLook({ borders, chosen: next, made }),
    change,
    takeBack: steps.length || all.length ? takeBack : null,
  }
}
