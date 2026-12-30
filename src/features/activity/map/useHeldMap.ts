import { type RefObject, useEffect, useRef, useState } from 'react'
import type { AreaPin } from './area/onMap/AreaPins'
import { heldMap } from './HeldMap'
import type { Hand, MapView } from './mapView'
import type { WayMap } from './WayMap'

interface HeldInBox {
  box: RefObject<HTMLDivElement | null>
  hand: Hand
  pins: AreaPin[]
  tap: () => void
}

// The one map of the app, in this box as long as it is there.
export function useHeldMap(view: MapView): HeldInBox {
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
