import { useState } from 'react'
import type { Correction } from '@/domain/activity'
import { isLeft } from '@/features/activity/tiles/tileChanges'
import { bordersOf, movedTo, ownOf } from '@/features/activity/tiles/tiles'
import type { Corrections, SavedWay } from '@/features/activity/way/useSavedWay'
import type { Stretch } from '@/map/mapView'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/device'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { wayOf } from '@/rules/activity/way/wayOf'
import { type Look, NOTHING } from './look'

interface Step extends Look {
  said: Correction | null
}

export interface Change {
  said: Correction | null
  before: Stretch
  ends: Stretch
  made?: number[]
}

interface Steps extends Look {
  begin: (look: Look) => void
  mark: (chosen: Stretch) => void
  change: (change: Change) => void
  takeBack: (() => void) | null
}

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
