import { useActivityAreaName } from '@/frontend/features/activity/hooks/map/useActivityAreaName'
import { type ReactElement, useSyncExternalStore } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import type { MapAreaPin } from '@/frontend/schemas/map/mapView'
import { ACTIVITY_PIN_LOOK } from '@/frontend/features/activity/config/activityMap'
import { useApp } from '@/frontend/hooks/app/useApp'
import { areaNow, percentOf } from '@/frontend/utils/map/mapAreaNow'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaButtonProps {
  pin: MapAreaPin
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaButton({ pin }: ActivityAreaButtonProps): ReactElement {
  const { t } = useApp()
  const { area } = pin
  const chosen = useSyncExternalStore(mapPicked.chosen.subscribe, mapPicked.chosen.now, () => null)
  const { state, progress } = areaNow(usePhoneOfflineMaps(), area)
  const percent = progress ? percentOf(progress) : 0
  const name = useActivityAreaName(area)
  const isOnItsWay = state === 'going' || state === 'waiting'

  return (
    <button
      type="button"
      className={ACTIVITY_PIN_LOOK}
      aria-label={name ? `${t('activity.area.get')}, ${name}` : t('activity.area.get')}
      aria-pressed={chosen?.id === area.id}
      onClick={() => mapPicked.chosen.tell(area)}
    >
      <span className="mb-1 max-w-220 truncate px-6 py-4 text-16 transition-opacity duration-med text-shadow-pin empty:opacity-0">
        {name}
      </span>
      <span className="relative grid h-55 w-46 place-content-center pb-11 text-on-accent drop-shadow-pin [--icon:19px]">
        <svg viewBox="0 0 60 72" className="absolute inset-0 -z-1 overflow-visible" aria-hidden="true">
          <path className="fill-float" d="M30 71C26 61 3 50 3 29a27 27 0 0 1 54 0C57 50 34 61 30 71Z" />
          {isOnItsWay ? (
            <circle className="fill-none stroke-card-3" cx="30" cy="29" r="23" strokeWidth="4.5" />
          ) : (
            <circle className="fill-accent" cx="30" cy="29" r="19" />
          )}
          {(isOnItsWay || state === 'stopped') && (
            <circle
              className="fill-none stroke-accent-line"
              cx="30"
              cy="29"
              r="23"
              pathLength="1"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={`${percent / 100} 1`}
              transform="rotate(-90 30 29)"
            />
          )}
        </svg>
        {isOnItsWay ? <span className="text-label">{percent}%</span> : <UiIcon name="arrowDown" />}
      </span>
      <span className="relative -mt-2 h-20 w-1.5 bg-[linear-gradient(var(--color-float),var(--color-label)_40%)] after:absolute after:-bottom-2.5 after:-left-3.75 after:h-5 after:w-9 after:rounded-circle after:bg-label after:ring-5 after:ring-label/16" />
    </button>
  )
}
