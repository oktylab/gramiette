import type { UiSpan } from '@/frontend/schemas/uiShapes'
import type { Correction } from '@/shared/schemas/activity/activityTrack'
import type { ActivityCorrections, ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ActivityChange, ActivityLook } from '@/frontend/features/activity/schemas/activityEditing'
import { useState } from 'react'
import { isLeft } from '@/frontend/features/activity/utils/edit/activityTileChanges'
import { partBordersOf, movedTo, ownTimeOf } from '@/frontend/features/activity/utils/edit/activityTiles'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityParts } from '@/frontend/features/activity/utils/parts/activityParts'
import { activityWay } from '@/shared/calculations/activity/way/way'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Step extends ActivityLook {
  said: Correction | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Steps extends ActivityLook {
  begin: (look?: Partial<ActivityLook>) => void
  mark: (chosen: UiSpan) => void
  change: (change: ActivityChange) => void
  takeBack: (() => void) | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivitySteps(way: ActivitySavedWay | null, { all, add, undo }: ActivityCorrections): Steps {
  const { t } = useApp()
  const [look, setLook] = useState<ActivityLook>({ borders: [], chosen: null, made: [] })
  const [steps, setSteps] = useState<Step[]>([])
  const { borders, made } = look

  function change({ said, before, ends, made: next = made }: ActivityChange): void {
    if (way && said && !isLeft(way.fixes, [...all, said])) {
      phoneHaptics.feel('failed')
      noticeToasts.show(t('activity.edit.nothing'), { bad: true })
      return
    }
    phoneHaptics.feel('done')
    setSteps([...steps, { ...look, said }])
    setLook({ borders: movedTo(borders, before, ends), chosen: ends, made: next })
    if (said) add(said)
  }
  function takeBack(): void {
    const [step, said] = [steps.at(-1), all.at(-1)]
    phoneHaptics.feel('done')
    setSteps(steps.slice(0, -1))
    if (step) setLook(step)
    else if (said && way) {
      const before = all.slice(0, -1)
      const read = activityParts(way.fixes, activityWay(way.fixes, before), before)
      setLook({
        borders: partBordersOf(read, ownTimeOf(way.fixes)),
        chosen: { from: said.from, to: said.to },
        made: [],
      })
    }
    if (!step || step.said) undo()
  }

  return {
    ...look,
    begin: (next) => {
      setSteps([])
      setLook({ borders: [], chosen: null, made: [], ...next })
    },
    mark: (next) => setLook({ ...look, chosen: next }),
    change,
    takeBack: steps.length || all.length ? takeBack : null,
  }
}
