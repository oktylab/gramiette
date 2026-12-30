'use client'
import { type ReactElement, useEffect, useState, useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui'
import type { AreaPin } from '@/map/mapView'
import { useApp } from '@/page/app/useApp'
import type { Area } from '@/page/atlas/offline/area'
import { areaNames } from '@/page/atlas/offline/areaNames'
import { areaNow, type AreaState } from '@/page/atlas/offline/areaNow'
import { percentOf } from '@/page/atlas/offline/percentOf'
import { chosenArea } from '@/page/atlas/offline/pickedAreas'
import { useOfflineMaps } from '@/page/atlas/offline/useOfflineMaps'

const PIN_CLASS: Record<AreaState, string> = {
  missing: 'act-area',
  going: 'act-area is-loading',
  waiting: 'act-area is-loading',
  stopped: 'act-area is-begun',
  here: 'act-area',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AreaButton({ pin }: { pin: AreaPin }): ReactElement {
  const { t } = useApp()
  const { area } = pin
  const chosen = useSyncExternalStore(chosenArea.subscribe, chosenArea.now, () => null)
  const { state, progress } = areaNow(useOfflineMaps(), area)
  const percent = progress ? percentOf(progress) : 0
  const name = useAreaName(area)
  const isOnItsWay = state === 'going' || state === 'waiting'
  return (
    <button
      type="button"
      className={PIN_CLASS[state]}
      aria-label={name ? `${t('act.area.get')}, ${name}` : t('act.area.get')}
      aria-pressed={chosen?.id === area.id}
      onClick={() => chosenArea.tell(area)}
      style={{ '--share': percent / 100 }}
    >
      <span className={name ? 'act-area-name is-known' : 'act-area-name'}>{name}</span>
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useAreaName(area: Area): string {
  const [last, setLast] = useState({ id: area.id, name: '' })
  useEffect(() => {
    let isOpen = true
    void areaNames.load(area).then((name) => isOpen && name && setLast({ id: area.id, name }))
    return () => {
      isOpen = false
    }
  }, [area])
  return areaNames.get(area) || (last.id === area.id ? last.name : '')
}
