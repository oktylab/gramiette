import { useEffect, useState } from 'react'
import type { Area } from '@/page/map/offline/area'
import { nameOfArea } from '@/page/map/offline/nameOfArea'

// What a place is called. Empty until it is known, and without a network. A step on in the same area keeps the name until
// there is another one.
export function useAreaName(area: Area): string {
  const [known, setKnown] = useState({ area, name: '' })
  useEffect(() => {
    let isOpen = true
    void nameOfArea(area).then(
      (name) => isOpen && setKnown({ area, name }),
      () => null,
    )
    return () => {
      isOpen = false
    }
  }, [area])
  return known.area.id === area.id ? known.name : ''
}
