'use client'
import { type ReactElement, useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { areaNow } from '@/page/map/offline/areaState'
import { percentOf } from '@/page/map/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { PIN_CLASS } from './AreaButton.const'
import { chosenArea } from './chosenArea'
import type { AreaPin } from './onMap/AreaPins'
import { useAreaName } from './useAreaName'

// A pin on a place that is not on the phone, with its name where the map does not say it already. While it is loaded, its edge
// fills, and one that was cut off keeps what it has.
export function AreaButton({ pin }: { pin: AreaPin }): ReactElement {
  const { t } = useApp()
  const { area, town, written } = pin
  const chosen = useSyncExternalStore(chosenArea.subscribe, chosenArea.now, () => null)
  const { state, progress } = areaNow(useOfflineMaps(), area)
  const percent = progress ? percentOf(progress) : 0
  const near = useAreaName(town === null ? area : null)
  const name = town ?? near
  const isOnItsWay = state === 'going' || state === 'waiting'
  return (
    <button
      type="button"
      className={PIN_CLASS[state]}
      aria-label={name ? `${t('act.area.get')}, ${name}` : t('act.area.get')}
      aria-pressed={chosen?.id === area.id}
      onClick={() => chosenArea.choose(area)}
      style={{ '--share': percent / 100 }}
    >
      <span className={name && !written.includes(name) ? 'act-area-name is-known' : 'act-area-name'}>{name}</span>
      <span className="act-area-pin">
        <svg viewBox="0 0 60 72" aria-hidden="true">
          <path d="M30 71C26 61 3 50 3 29a27 27 0 0 1 54 0C57 50 34 61 30 71Z" />
          <circle cx="30" cy="29" r="19" />
          <circle className="is" cx="30" cy="29" r="23" pathLength="1" transform="rotate(-90 30 29)" />
        </svg>
        {isOnItsWay ? <span>{percent}%</span> : <Icon name="arrowDown" />}
      </span>
      <span className="act-area-line" />
    </button>
  )
}
