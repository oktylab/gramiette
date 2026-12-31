import type { KeyboardEvent, ReactElement } from 'react'
import { UiCounter, UiIcon, UiRuler } from '@/frontend/components/ui'
import type { MapTheme } from '@/frontend/config/map/map'
import { type MapFineAmount, type MapFineKey, MAP_FINE } from '@/frontend/config/map/mapFine'
import { clamp } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UI_LENS_LOOKS } from '@/frontend/config/ui/uiSheetLooks'
import { ACTIVITY_FINE_VALUE_LOOK } from '@/frontend/features/activity/config/activityFine'
import { fineText, hueBand, hueNow } from '@/frontend/features/activity/utils/view/activityFineRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityFineRowProps {
  of: MapFineKey
  theme: MapTheme
  held: MapFineKey | null
  onHold: () => void
  onRest: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityFineRow({ of: key, theme, held, onHold, onRest }: ActivityFineRowProps): ReactElement {
  const { t, fmt } = useApp()
  const fine = useAppStoredValue(storageValues.fineMap)
  const about: MapFineAmount = MAP_FINE[key]
  const { min, max, step, first, unit } = about
  const [value, title] = [fine[key], t(`activity.map.fine.${key}`)]
  const say = fineText(about, value, fmt, t)
  const change = (next: number): void => storageValues.fineMap.change({ [key]: next })
  const isHeld = held === key
  const lens = held && !isHeld ? 'away' : 'rest'
  const isChanged = value !== first
  const hue = hueNow(key, theme, fine)
  function onKey(event: KeyboardEvent): void {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    if (!way) return
    event.preventDefault()
    change(Number(clamp(value + way * step, min, max).toFixed(3)))
  }
  return (
    <div
      className={uiLooks(
        'grid min-h-52 grid-cols-[7rem_minmax(0,1fr)_5rem] items-center gap-x-8 leading-1.25 @max-[20.5rem]:grid-cols-[minmax(0,1fr)_auto] @max-[20.5rem]:pb-8',
        UI_LENS_LOOKS[lens],
      )}
      data-held={isHeld || undefined}
      data-shrinks=""
    >
      <span className={uiLooks('origin-left transition-[scale] duration-med ease-soft', isHeld && 'scale-84')}>
        {title}
      </span>
      <div
        className="-mx-20 @max-[20.5rem]:col-span-full @max-[20.5rem]:row-start-2 @max-[20.5rem]:-mx-12"
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={say}
        onKeyDown={onKey}
      >
        <UiRuler
          value={value}
          min={min}
          max={max}
          step={step}
          ten={unit === 'compass' ? 18 : undefined}
          fine={{ look: isHeld ? 'held' : 'fine', usual: first, band: hueBand(key, theme, fine), onRest }}
          show={() => ''}
          onChange={(next) => {
            onHold()
            change(next)
          }}
        />
      </div>
      <button
        type="button"
        className={uiLooks(ACTIVITY_FINE_VALUE_LOOK, isHeld && 'scale-84')}
        disabled={!isChanged}
        aria-label={isChanged ? `${title}, ${t('activity.map.fine.back')}` : `${title}, ${say}`}
        onClick={() => change(first)}
      >
        {isChanged && <UiIcon name="undo" look="quiet" />}
        {hue ? (
          <i className="size-24 rounded-circle" style={{ background: hue }} />
        ) : (
          <output className="tabular-nums">
            <UiCounter text={say} value={value} />
          </output>
        )}
      </button>
    </div>
  )
}
