import { type MouseEvent, type PointerEvent, type ReactElement, useRef, useState } from 'react'
import { DAY_MINUTES } from '@/domain/clock'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { capturePointer } from '@/page/gestures/pointer'
import { haptic } from '@/page/native/device'
import { DayRuler } from './DayRuler'
import { type MealBand, SNAP, withMoved } from './mealBand'
import { MealBlock } from './MealBlock'
import { MealBorder } from './MealBorder'
import { borderBy, bordersOf, type HandleProps, PER_MINUTE, type Pull, pulled, type Pulled } from './pulled'

const STEPS: Partial<Record<string, number>> = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }

const SLOP_PX = 6

interface MealDayProps {
  bands: MealBand[]
  onKeep: (bands: MealBand[]) => unknown
  onOpen: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function MealDay({ bands: saved, onKeep, onOpen }: MealDayProps): ReactElement {
  const { user } = useApp()
  const drag = useBandDrag({ bands: saved, dayStart: user.settings.dayStartHour * 60, onKeep, onTap: onOpen })
  const { bands } = drag
  const tops = bordersOf(bands)
  const timeOf = (border: number): number => bands[border]?.at ?? (bands[0]?.at ?? 0) + DAY_MINUTES
  const lifts = drag.meal ? ' lifts' : ''
  const pulls = drag.border === null ? '' : ' pulls'
  const fixed = bands.map((band, index) => ({ ...band, index })).sort((a, b) => a.id.localeCompare(b.id))
  return (
    <div className={`mday${lifts}${pulls}`} style={{ height: tops.at(-1), transform: `translateY(${drag.shift}px)` }}>
      <div className="mday-sky">
        <i style={{ top: -(bands[0]?.at ?? 0) * PER_MINUTE, height: 2 * DAY_MINUTES * PER_MINUTE }} />
      </div>
      <DayRuler
        from={bands[0]?.at ?? 0}
        borders={tops.map((_, border) => timeOf(border))}
        held={drag.border === null ? null : timeOf(drag.border)}
      />
      {fixed.map(({ index, ...band }) => (
        <MealBlock
          key={band.id}
          band={band}
          isFirst={!index}
          isLifted={band.id === drag.meal}
          top={band.id === drag.meal ? drag.top : (tops[index] ?? 0)}
          onOpen={() => onOpen(band.id)}
          handle={bands.length > 1 ? drag.handle('meal', index) : null}
        />
      ))}
      {tops.map((top, border) => {
        const index = border % bands.length
        const at = timeOf(border)
        return (
          <MealBorder
            key={border}
            top={top}
            at={at}
            isHeld={index === drag.border}
            meal={bands[index]?.id ?? ''}
            handle={drag.handle('border', index)}
          />
        )
      })}
    </div>
  )
}

interface Drag {
  bands: MealBand[]
  dayStart: number
  onKeep: (bands: MealBand[]) => unknown
  onTap: (id: string) => void
}

interface BandDrag extends Pulled {
  handle: (kind: Pull['kind'], index: number) => HandleProps
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useBandDrag({ bands: saved, dayStart, onKeep, onTap }: Drag): BandDrag {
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
