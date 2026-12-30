import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import { clamp } from '@/domain/numbers'
import { capturePointer } from '@/page/gestures/capturePointer'
import { haptic } from '@/page/native/haptics'
import { bordersOf } from './bandLayout'
import { borderBy, type Pull, pulled, type Pulled } from './bandPull'
import type { HandleProps } from './HandleProps'
import { type MealBand, withMoved } from '@/features/you/meals/mealBands'
import { SLOP_PX, SNAP } from '@/features/you/meals/mealBands.const'
import { STEPS } from './useBandDrag.const'

interface Drag {
  bands: MealBand[]
  dayStart: number
  onKeep: (bands: MealBand[]) => unknown
  /** a tap on a border was meant for the meal under it: two borders cover a short one */
  onTap: (id: string) => void
}

interface BandDrag extends Pulled {
  handle: (kind: Pull['kind'], index: number) => HandleProps
}

// The borders and the meals follow the finger, and are kept when it lets go.
export function useBandDrag({ bands: saved, dayStart, onKeep, onTap }: Drag): BandDrag {
  const held = useRef<(Pull & { y: number }) | null>(null)
  const isTap = useRef(false)
  const still = { bands: saved, border: null, meal: null, shift: 0, top: 0 }
  const [moving, setMoving] = useState<Pulled | null>(null)
  const shown = moving ?? still

  function move({ clientY }: PointerEvent): void {
    const pull = held.current
    if (!pull) return
    const by = clientY - pull.y
    if (pull.by !== null || Math.abs(by) > SLOP_PX) pull.by = by
    const next = pulled(pull, dayStart)
    if (next.bands.some(({ id, at }, i) => shown.bands[i]?.id !== id || shown.bands[i].at !== at)) haptic('step')
    setMoving(next)
  }
  async function keep(bands: MealBand[]): Promise<void> {
    setMoving({ ...still, bands })
    await onKeep(bands)
    if (!held.current) setMoving(null)
  }
  function letGo(): void {
    if (!held.current) return
    isTap.current = held.current.by === null
    held.current = null
    if (isTap.current) setMoving(null)
    else void keep(shown.bands)
  }
  function click({ currentTarget, clientY }: MouseEvent): void {
    if (!isTap.current) return
    isTap.current = false
    const day = currentTarget.closest('.mday')?.getBoundingClientRect().top ?? 0
    const under = bordersOf(shown.bands).findLastIndex((top) => top <= clientY - day)
    const id = shown.bands[under]?.id
    if (id) onTap(id)
  }

  const handle: BandDrag['handle'] = (kind, index) => ({
    'data-noswipe': true,
    onPointerDown: (event) => {
      if (held.current || !event.isPrimary) return
      capturePointer(event.currentTarget, event.pointerId)
      held.current = { kind, index, start: shown.bands, by: null, y: event.clientY }
      haptic('on')
      move(event)
    },
    onPointerMove: move,
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onClick: click,
    onKeyDown: (event) => {
      const step = STEPS[event.key]
      if (!step) return
      event.preventDefault()
      const { bands } = shown
      const to = clamp(index + step, 0, bands.length - 1)
      void keep(kind === 'border' ? borderBy(bands, index, step * SNAP, dayStart) : withMoved(bands, index, to))
    },
  })
  return { ...shown, handle }
}
