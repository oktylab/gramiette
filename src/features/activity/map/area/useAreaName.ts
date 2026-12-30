import { useEffect, useState } from 'react'
import type { Area } from '@/page/map/offline/area'
import { nameOfArea } from '@/page/map/offline/nameOfArea'

// What a place is called. Empty until it is known, without a network, and when nobody asks.
export function useAreaName(area: Area | null): string {
  const [known, setKnown] = useState({ area, name: '' })
  useEffect(() => {
    if (!area) return
    let isOpen = true
    void nameOfArea(area).then(
      (name) => isOpen && setKnown({ area, name }),
      () => null,
    )
    return () => {
      isOpen = false
    }
  }, [area])
  return known.area === area ? known.name : ''
}
