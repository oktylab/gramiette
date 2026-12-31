import type { ReactElement, ReactNode } from 'react'
import {
  ACTIVITY_BOTTOM_LOOKS,
  ACTIVITY_PANEL_LOOKS,
  type ActivityPanelSize,
  ACTIVITY_HANDLE_LOOK,
} from '@/frontend/features/activity/config/activityPanel'
import { useActivityPanelMotion } from '@/frontend/features/activity/hooks/panel/useActivityPanelMotion'
import { useActivityPanelSize } from '@/frontend/features/activity/hooks/panel/useActivityPanelSize'
import { useActivityPanelStops } from '@/frontend/features/activity/hooks/panel/useActivityPanelStops'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPanelLayoutProps {
  size: ActivityPanelSize
  isUp?: boolean
  onUp?: ((isUp: boolean) => void) | undefined
  picture: (coveredPx: number) => ReactNode
  over?: ReactNode
  foot?: ReactNode
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityPanelLayout(props: ActivityPanelLayoutProps): ReactElement {
  const { size, isUp = false, onUp, picture, over, foot, children } = props
  const { t } = useApp()
  const isEdited = size === 'editing'
  const isWide = useUiWide() && !isEdited
  const { page, panel, bottom, heights } = useActivityPanelSize(size)
  const { stops, stop, goTo, tap, isMore } = useActivityPanelStops(heights, isUp, onUp)
  const covered = isWide ? 0 : heights[stop]
  useActivityPanelMotion({ page, panel, heights, stops, stop, onStop: goTo })
  const usual = foot ? 'foot' : 'free'
  const end = isEdited ? 'editing' : usual

  return (
    <div
      ref={page}
      className="group/act relative h-dvh overflow-hidden [--beside:calc(14px+var(--spacing-safe-r))] wide:not-data-[size=editing]:[--beside:calc(var(--spacing-panel)+12px)]"
      data-size={size}
      data-up={isUp || isWide ? '' : undefined}
      style={{ '--high': `${heights.up}px`, '--shown': `${covered}px`, '--over': `${isWide ? 0 : heights.up}px` }}
    >
      <div className="absolute inset-0">{picture(covered)}</div>
      {over}
      <section
        ref={panel}
        className={uiLooks(
          'absolute inset-x-0 bottom-0 z-2 flex h-(--high) touch-none flex-col bg-layer transition-[translate] duration-slow ease-soft [--ground:var(--color-layer)] group-data-up/act:touch-auto tuning:translate-y-[110%]',
          ACTIVITY_PANEL_LOOKS[size].card,
        )}
      >
        {!isWide && stops.length > 1 && (
          <button
            type="button"
            className={ACTIVITY_HANDLE_LOOK}
            aria-label={t(isMore ? 'activity.panel.more' : 'activity.panel.less')}
            aria-expanded={!isMore}
            onClick={tap}
          />
        )}
        <div
          className={uiLooks(
            'min-h-0 flex-1 overflow-hidden [--seen:calc(1-1.6*var(--low,0))] *:transition-opacity *:duration-med *:ease-soft group-data-up/act:overflow-y-auto group-data-up/act:overscroll-contain group-data-up/act:not-data-scrolled:touch-pan-down',
            ACTIVITY_PANEL_LOOKS[size].body,
            ACTIVITY_BOTTOM_LOOKS[end].body,
          )}
          data-panel-body=""
        >
          {children}
        </div>
      </section>
      <div
        ref={bottom}
        className={uiLooks(
          'pointer-events-none absolute inset-x-0 bottom-0 transition-[translate] duration-slow ease-soft tuning:translate-y-[110%]',
          ACTIVITY_BOTTOM_LOOKS[end].bottom,
        )}
        data-panel-foot={foot ? '' : undefined}
      >
        {foot}
      </div>
    </div>
  )
}
