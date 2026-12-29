import { type RefObject, useEffect, useRef, useState } from 'react'
import { heldMap } from './HeldMap'
import type { MapView, WayMap } from './WayMap'

interface HeldInBox {
  box: RefObject<HTMLDivElement | null>
  /** by a finger, away from what it shows by itself */
  isMoved: boolean
  comeBack: () => void
}

// The one map of the app, in this box as long as it is there.
export function useHeldMap(view: MapView): HeldInBox {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<WayMap | null>(null)
  const first = useRef(view)
  const [isMoved, setMoved] = useState(false)

  useEffect(() => {
    if (!box.current) return
    map.current = heldMap.hold(box.current, first.current, setMoved)
    return () => {
      map.current = null
      heldMap.leave()
    }
  }, [])
  useEffect(() => map.current?.show(view))

  return { box, isMoved, comeBack: () => map.current?.comeBack() }
}
