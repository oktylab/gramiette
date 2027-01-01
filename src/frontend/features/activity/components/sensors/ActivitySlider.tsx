import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode } from 'react'
import type { ActivityChartHand } from '@/frontend/features/activity/schemas/activityCharts'
import { useUiDrag } from '@/frontend/hooks/ui/useUiDrag'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySliderProps {
  label: string
  value: { max: number; now: number; says: string }
  px: number
  hand: ActivityChartHand
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySlider({ label, value, px, hand, children }: ActivitySliderProps): ReactElement {
  const { onHold, onShare, onStep, onLeave } = hand
  function read({ clientX, currentTarget }: PointerEvent<HTMLElement>): void {
    onShare(clamp((clientX - currentTarget.getBoundingClientRect().left) / Math.max(1, px), 0, 1))
  }
  const along = useUiDrag(read, { held: onHold, done: onLeave })
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    onStep(by)
  }

  return (
    <div
      className="cursor-pointer touch-pan-y"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={value.max}
      aria-valuenow={value.now}
      aria-valuetext={value.says}
      onKeyDown={step}
      {...along}
    >
      {children}
    </div>
  )
}
