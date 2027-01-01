import { useLayoutEffect, useMemo } from 'react'
import { useActivityFloorSlot } from '@/frontend/features/activity/hooks/panel/useActivityFloorSlot'
import { ActivityFloor } from '@/frontend/features/activity/services/ActivityFloor'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityFloor(): ActivityFloor {
  const slot = useActivityFloorSlot()
  const isWide = useUiWide()
  const floor = useMemo(() => new ActivityFloor(), [])
  useLayoutEffect(() => {
    const part = slot?.closest<HTMLElement>('[data-carries]')
    return part && slot ? floor.stands(part, slot) : undefined
  }, [floor, slot, isWide])
  return floor
}
