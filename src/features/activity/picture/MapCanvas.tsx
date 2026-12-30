'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { createPortal } from 'react-dom'
import { type ReactElement, type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui'
import { AreaButton } from '@/features/activity/area/AreaButton'
import { AreaSheet } from '@/features/activity/area/AreaSheet'
import { useGoOn } from '@/features/activity/area/useGoOn'
import { MapSheet } from '@/features/activity/sheet/MapSheet'
import { heldMap } from '@/map/HeldMap'
import type { AreaPin, Hand, MapView } from '@/map/mapView'
import type { WayMap } from '@/map/WayMap'
import { useApp } from '@/page/app/useApp'
import { chosenArea } from '@/page/atlas/offline/pickedAreas'
import { HereButton } from './HereButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      {chosen && <AreaSheet area={chosen} onClose={() => chosenArea.tell(null)} />}
      <MapSheet open={isChoosing} onClose={() => setChoosing(false)} />
    </>
  )
}

interface HeldInBox {
  box: RefObject<HTMLDivElement | null>
  hand: Hand
  pins: AreaPin[]
  tap: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useHeldMap(view: MapView): HeldInBox {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<WayMap | null>(null)
  const first = useRef(view)
  const [hand, setHand] = useState<Hand>('off')
  const [pins, setPins] = useState<AreaPin[]>([])

  useEffect(() => {
    if (!box.current) return
    map.current = heldMap.hold(box.current, first.current, { moved: setHand, pinned: setPins })
    return () => {
      map.current = null
      heldMap.leave()
    }
  }, [])
  useEffect(() => map.current?.show(view))

  return { box, hand, pins, tap: () => map.current?.tap() }
}
