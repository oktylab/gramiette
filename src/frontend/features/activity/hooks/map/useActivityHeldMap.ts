import { type RefObject, useEffect, useRef, useState } from 'react'
import type { MapAreaPin, MapHandState, MapView } from '@/frontend/schemas/map/mapView'
import { mapHeld } from '@/frontend/services/map/canvas/MapHeld'
import type { MapWay } from '@/frontend/services/map/canvas/MapWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityHeldMap {
  box: RefObject<HTMLDivElement | null>
  hand: MapHandState
  pins: MapAreaPin[]
  tap: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityHeldMap(view: MapView): ActivityHeldMap {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MapWay | null>(null)
  const first = useRef(view)
  const [hand, setHand] = useState<MapHandState>('off')
  const [pins, setPins] = useState<MapAreaPin[]>([])

  useEffect(() => {
    if (!box.current) return
    map.current = mapHeld.hold(box.current, first.current, { moved: setHand, pinned: setPins })
    return () => {
      map.current = null
      mapHeld.leave()
    }
  }, [])
  useEffect(() => map.current?.show(view))

  return { box, hand, pins, tap: () => map.current?.tap() }
}
