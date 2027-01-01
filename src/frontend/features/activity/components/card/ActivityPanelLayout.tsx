import { type ReactElement, type ReactNode, useState } from 'react'
import {
  ACTIVITY_BOTTOM_LOOKS,
  ACTIVITY_FLOOR_LOOKS,
  ACTIVITY_PANEL_LOOKS,
  type ActivityPanelSize,
  ACTIVITY_HANDLE_LOOK,
} from '@/frontend/features/activity/config/activityPanel'
import { ActivityFloorSlot } from '@/frontend/features/activity/hooks/panel/useActivityFloorSlot'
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
  head?: (onUp: ((isUp: boolean) => void) | undefined) => ReactNode
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityPanelLayout(props: ActivityPanelLayoutProps): ReactElement {
  const { size, isUp, onUp, picture, over, foot, head, children } = props
  const { t } = useApp()
  const isEdited = size === 'editing'
  const isWide = useUiWide() && !isEdited
  const { page, panel, bottom, heights, ground } = useActivityPanelSize(size)
  const { stops, stop, goTo, tap, isMore, onMore } = useActivityPanelStops(heights, isUp, onUp)
  const covered = isWide ? 0 : heights[stop]
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useActivityPanelMotion({ page, panel, heights, ground, stops, stop, onStop: goTo })
  const usual = foot ? 'foot' : 'free'
  const end = isEdited ? 'editing' : usual

  return (
    <div
      ref={page}
      className="group/act relative h-dvh overflow-clip [--beside:calc(14px+var(--spacing-safe-r))] wide:not-data-[size=editing]:[--beside:calc(var(--spacing-panel)+12px)]"
      data-size={size}
      data-up={isUp || isWide ? '' : undefined}
      style={{ '--high': `${heights.up}px`, '--shown': `${covered}px` }}
    >
      <ActivityFloorSlot value={slot}>
        <div className="absolute inset-0">{picture(covered)}</div>
      </ActivityFloorSlot>
      {over}
      <section
        ref={panel}
        className={uiLooks(
          'group/card peer/card absolute inset-x-0 bottom-0 z-2 flex h-(--high) touch-none flex-col bg-layer [--ground:var(--color-layer)] group-data-up/act:touch-auto after:absolute after:inset-x-0 after:top-full after:h-dvh after:bg-layer data-[floor=under]:pointer-events-none data-[floor=under]:bg-transparent data-[floor=under]:after:hidden',
          ACTIVITY_PANEL_LOOKS[size].card,
        )}
        data-carries={isWide ? undefined : ''}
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
            'min-h-0 flex-1 overflow-hidden [--seen:calc(1-1.6*var(--low,0))] *:transition-opacity *:duration-med *:ease-soft group-data-floor/card:invisible group-data-up/act:overflow-y-auto group-data-up/act:overscroll-contain group-data-up/act:not-data-scrolled:touch-pan-down',
            ACTIVITY_PANEL_LOOKS[size].body,
            ACTIVITY_BOTTOM_LOOKS[end].body,
          )}
          data-panel-body=""
        >
          {head?.(onMore)}
          {children}
        </div>
        <div
          ref={setSlot}
          className={isWide ? ACTIVITY_FLOOR_LOOKS.beside : ACTIVITY_FLOOR_LOOKS.over}
          data-carries={isWide ? '' : undefined}
        />
      </section>
      <div
        ref={bottom}
        className={uiLooks(
          'pointer-events-none absolute inset-x-0 bottom-0 peer-data-floor/card:invisible',
          ACTIVITY_BOTTOM_LOOKS[end].bottom,
        )}
        data-panel-foot={foot ? '' : undefined}
      >
        {foot}
      </div>
    </div>
  )
}
