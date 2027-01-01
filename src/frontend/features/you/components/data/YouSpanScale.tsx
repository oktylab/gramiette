import { type ReactElement, useState } from 'react'
import { ChartScaleBars } from '@/frontend/components/charts/ChartScaleBars'
import { ChartScaleEnd } from '@/frontend/components/charts/ChartScaleEnd'
import { CHART_SCALE, CHART_SCALE_FRAME_LOOK } from '@/frontend/config/charts/chartScale'
import { spanBars } from '@/frontend/features/you/utils/data/youSpan'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import type { UiSpan } from '@/frontend/schemas/uiShapes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSpanScaleProps {
  amounts: number[]
  span: UiSpan
  onPull: (side: keyof UiSpan, place: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSpanScale({ amounts, span, onPull }: YouSpanScaleProps): ReactElement {
  const { t } = useApp()
  const [box, { width }] = useUiSize()
  const [isHeld, setIsHeld] = useState(false)
  const bars = spanBars(amounts, Math.max(1, Math.floor(width / CHART_SCALE.apartPx)))
  const xOf = (place: number): number => (place * width) / amounts.length
  const [left, right] = [xOf(span.from), xOf(span.to)]
  const inked = bars.map(({ share, at }) => ({
    share: share * 0.6,
    ink: at > span.from && at < span.to ? 'var(--color-label)' : 'var(--color-card-3)',
  }))
  return (
    <div className="mx-10 overflow-visible rounded-[9px] bg-soft">
      <div ref={box} className="relative data-held:*:transition-none" data-held={isHeld ? '' : undefined}>
        <svg className="block overflow-visible" width={width} height={CHART_SCALE.heightPx} aria-hidden="true">
          <ChartScaleBars bars={inked} width={width} size={CHART_SCALE} />
        </svg>
        <span className={CHART_SCALE_FRAME_LOOK} style={{ left, width: right - left }} />
        {(['from', 'to'] as const).map((side) => (
          <ChartScaleEnd
            key={side}
            side={side}
            x={side === 'from' ? left : right}
            width={width}
            label={t(`you.span.${side}`)}
            onPull={(x) => {
              setIsHeld(true)
              onPull(side, (x / width) * amounts.length)
            }}
            onDone={() => setIsHeld(false)}
          />
        ))}
      </div>
    </div>
  )
}
