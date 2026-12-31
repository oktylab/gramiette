import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode, Ref } from 'react'
import { useUiDrag } from '@/frontend/hooks/ui/useUiDrag'
import { clamp } from '@/shared/utils/numbers'
import { ACTIVITY_SLIDER_LOOKS } from '@/frontend/features/activity/config/activityGraph'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySliderProps {
  ref?: Ref<HTMLDivElement>
  look: keyof typeof ACTIVITY_SLIDER_LOOKS
  label: string
  value: { max: number; now: number; says: string }
  track: { fromPx: number; px: number }
  onShare: (share: number) => void
  onStep: (by: number) => void
  onLeave?: () => void
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySlider(props: ActivitySliderProps): ReactElement {
  const { ref, look, label, value, track, onShare, onStep, onLeave, children } = props
  const along = useUiDrag(({ clientX, currentTarget }: PointerEvent<HTMLElement>) => {
    const { left } = currentTarget.getBoundingClientRect()
    onShare(clamp((clientX - left - track.fromPx) / Math.max(1, track.px), 0, 1))
  }, onLeave)
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    onStep(by)
  }

  return (
    <div
      ref={ref}
      className={ACTIVITY_SLIDER_LOOKS[look]}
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
