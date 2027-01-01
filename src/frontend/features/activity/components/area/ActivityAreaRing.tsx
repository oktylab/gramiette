import type { ReactElement } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaRingProps {
  share: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaRing({ share }: ActivityAreaRingProps): ReactElement {
  return (
    <span className="@container-size absolute inset-0">
      <svg className="size-full overflow-visible" aria-hidden="true">
        <rect
          x="2"
          y="2"
          rx="18"
          data-none={share ? undefined : ''}
          data-whole={share < 1 ? undefined : ''}
          style={{ '--share': share }}
          className="size-[calc(100%-4px)] fill-none stroke-label stroke-4 transition-[stroke-dasharray] duration-slow ease-soft [--long:calc(200cqw+200cqh-46.9px)] [stroke-dasharray:calc(var(--share)*var(--long))_calc((1-var(--share))*var(--long))] [stroke-dashoffset:calc(20px-50cqw)] [stroke-linecap:round] data-none:opacity-0 data-whole:duration-press"
        />
      </svg>
    </span>
  )
}
