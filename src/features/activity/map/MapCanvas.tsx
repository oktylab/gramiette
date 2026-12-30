'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { AreaButton } from './area/AreaButton'
import { AreaSheet } from './area/card/AreaSheet'
import { whereabouts } from '@/page/recording/Whereabouts'
import { chosenArea } from './area/chosenArea'
import { useGoOn } from './area/useGoOn'
import { isFinding } from './here/isFinding'
import { MapSheet } from './MapSheet'
import { useHeldMap } from './useHeldMap'
import type { MapView } from './mapView'

export function MapCanvas({ view }: { view: MapView }): ReactElement {
  const { t } = useApp()
  const { box, isMoved, pins, comeBack } = useHeldMap(view)
  const [isChoosing, setChoosing] = useState(false)
  const chosen = useSyncExternalStore(chosenArea.subscribe, chosenArea.now, () => null)
  const isSearching = useSyncExternalStore(whereabouts.subscribe, isFinding, () => false)
  useGoOn()

  return (
    <>
      <div ref={box} className="act-box" />
      <div className="act-corner">
        {!view.isEdited && (
          <button
            type="button"
            className="iconbtn"
            aria-label={t('act.map')}
            aria-expanded={isChoosing}
            onClick={() => setChoosing(!isChoosing)}
          >
            <Icon name="layers" />
          </button>
        )}
        {(view.isLive || isMoved) && (
          <button
            type="button"
            className={view.isLive && isSearching ? 'iconbtn act-finding' : 'iconbtn'}
            aria-pressed={view.isLive ? !isMoved : undefined}
            aria-label={t(view.isLive ? 'act.map.here' : 'act.map.whole')}
            onClick={() => {
              comeBack()
              if (view.isLive) void whereabouts.wake()
            }}
          >
            <Icon name={view.isLive ? 'gps' : 'frame'} fill={!isMoved} />
          </button>
        )}
      </div>
      {pins.map((pin) => createPortal(<AreaButton pin={pin} />, pin.box, pin.key))}
      {chosen && <AreaSheet area={chosen} onClose={() => chosenArea.choose(null)} />}
      <MapSheet open={isChoosing} onClose={() => setChoosing(false)} />
    </>
  )
}
