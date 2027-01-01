import { cloneElement, type ReactElement } from 'react'
import { clamp } from '@/shared/utils/numbers'
import { NUTRIENT_OVER_TARGET } from '@/frontend/config/nutrients/nutrient'
import type { UiFrame } from '@/frontend/utils/ui/uiDressed'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiBarProps {
  value: number
  max: number | null | undefined
  color?: string | undefined
  label?: string
  isThin?: boolean
  as?: UiFrame
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiBar({ value, max, color, label, isThin = false, as = <div /> }: UiBarProps): ReactElement {
  const goal = max ?? undefined
  const share = goal && goal > 0 ? value / goal : 0
  const progress = label
    ? {
        role: 'progressbar',
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': goal,
        'aria-valuenow': Math.round(value),
      }
    : { 'aria-hidden': true }
  const look = uiLooks(
    'relative overflow-hidden rounded-pill bg-(--track,var(--color-card-3))',
    isThin ? 'h-3' : 'h-6',
    as.props.className,
  )
  return cloneElement(
    as,
    { className: look, ...progress },
    <>
      {share > 0 && (
        <i
          className="block size-full rounded-pill bg-accent-line transition-transform duration-slow ease-soft"
          style={{ transform: `translateX(${(clamp(share, 0, 1) - 1) * 100}%)`, background: color }}
        />
      )}
      {share > NUTRIENT_OVER_TARGET && (
        <b
          className="absolute inset-y-0 -ms-1 w-2 bg-(--gap,var(--color-page)) in-data-sheet:bg-card-2"
          style={{ left: `${100 / share}%` }}
        />
      )}
    </>,
  )
}
