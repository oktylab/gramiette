import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import { YOU_MEAL_DAY } from '@/frontend/features/you/config/youMeals'
import type { YouMealBand } from '@/frontend/features/you/utils/meals/youMealBand'
import {
  bandsByKey,
  bandBordersOf,
  type YouHandleProps,
  type YouPull,
  type YouPulled,
  pulled,
} from '@/frontend/features/you/utils/meals/youPulled'
import { capturePointer } from '@/frontend/services/gestures/gestureFollowFinger'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBandDragged {
  bands: YouMealBand[]
  dayStart: number
  keep: (bands: YouMealBand[]) => unknown
  onTap: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBandDrag extends YouPulled {
  handle: (kind: YouPull['kind'], index: number) => YouHandleProps
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouBandDrag({ bands: saved, dayStart, keep, onTap }: YouBandDragged): YouBandDrag {
  const held = useRef<(YouPull & { y: number }) | null>(null)
  const isTap = useRef(false)
  const still = { bands: saved, border: null, meal: null, shift: 0, top: 0 }
  const [moving, setMoving] = useState<YouPulled | null>(null)
  const shown = moving ?? still

  function move({ clientY }: PointerEvent): void {
    const pull = held.current
    if (!pull) return
    const by = clientY - pull.y
    if (pull.by !== null || Math.abs(by) > YOU_MEAL_DAY.slopPx) pull.by = by
    const next = pulled(pull, dayStart)
    if (next.bands.some(({ id, at }, i) => shown.bands[i]?.id !== id || shown.bands[i].at !== at))
      phoneHaptics.feel('step')
    setMoving(next)
  }
  async function settle(bands: YouMealBand[]): Promise<void> {
    setMoving({ ...still, bands })
    await keep(bands)
    if (!held.current) setMoving(null)
  }
  function letGo(): void {
    if (!held.current) return
    isTap.current = held.current.by === null
    held.current = null
    if (isTap.current) setMoving(null)
    else void settle(shown.bands)
  }
  function click({ currentTarget, clientY }: MouseEvent): void {
    if (!isTap.current) return
    isTap.current = false
    const day = currentTarget.closest('[data-meal-day]')?.getBoundingClientRect().top ?? 0
    const under = bandBordersOf(shown.bands).findLastIndex((top) => top <= clientY - day)
    const id = shown.bands[under]?.id
    if (id) onTap(id)
  }

  const handle: YouBandDrag['handle'] = (kind, index) => ({
    'data-noswipe': true,
    onPointerDown: (event) => {
      if (held.current || !event.isPrimary) return
      capturePointer(event.currentTarget, event.pointerId)
      held.current = { kind, index, start: shown.bands, by: null, y: event.clientY }
      phoneHaptics.feel('on')
      move(event)
    },
    onPointerMove: move,
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onClick: click,
    onKeyDown: (event) => {
      const bands = bandsByKey({ kind, index, start: shown.bands }, event.key, dayStart)
      if (!bands) return
      event.preventDefault()
      void settle(bands)
    },
  })
  return { ...shown, handle }
}
