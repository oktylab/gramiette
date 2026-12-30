'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { type ReactElement, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { AreaButton } from './area/AreaButton'
import { AreaSheet } from './area/card/AreaSheet'
import { chosenArea } from './area/chosenArea'
import { useGoOn } from './area/useGoOn'
import { HereButton } from './here/HereButton'
import { MapSheet } from './MapSheet'
import { useHeldMap } from './useHeldMap'
import type { MapView } from './mapView'

export function MapCanvas({ view }: { view: MapView }): ReactElement {
  const { t } = useApp()
  const { box, hand, pins, tap } = useHeldMap(view)
  const [isChoosing, setChoosing] = useState(false)
  const chosen = useSyncExternalStore(chosenArea.subscribe, chosenArea.now, () => null)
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
        <HereButton {...{ view, hand }} onTap={tap} />
      </div>
      {pins.map((pin) => createPortal(<AreaButton pin={pin} />, pin.box, pin.key))}
      {chosen && <AreaSheet area={chosen} onClose={() => chosenArea.choose(null)} />}
      <MapSheet open={isChoosing} onClose={() => setChoosing(false)} />
    </>
  )
}
