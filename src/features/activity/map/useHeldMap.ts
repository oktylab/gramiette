import { type RefObject, useEffect, useRef, useState } from 'react'
import type { AreaPin } from './area/onMap/AreaPins'
import { heldMap } from './HeldMap'
import type { MapView } from './mapView'
import type { WayMap } from './WayMap'

interface HeldInBox {
  box: RefObject<HTMLDivElement | null>
  /** by a finger, away from what it shows by itself */
  isMoved: boolean
  pins: AreaPin[]
  comeBack: () => void
}

// The one map of the app, in this box as long as it is there.
export function useHeldMap(view: MapView): HeldInBox {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<WayMap | null>(null)
  const first = useRef(view)
  const [isMoved, setMoved] = useState(false)
  const [pins, setPins] = useState<AreaPin[]>([])

  useEffect(() => {
    if (!box.current) return
    map.current = heldMap.hold(box.current, first.current, { moved: setMoved, pinned: setPins })
    return () => {
      map.current = null
      heldMap.leave()
    }
  }, [])
  useEffect(() => map.current?.show(view))

  return { box, isMoved, pins, comeBack: () => map.current?.comeBack() }
}
