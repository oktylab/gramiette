import { useEffect, useState } from 'react'
import type { Area } from '@/page/map/offline/area'
import { areaNames } from '@/page/map/offline/known/areaNames'

// What a place is called. Empty until it is known, and without a network. A step on in the same area keeps the name until
// there is another one.
export function useAreaName(area: Area): string {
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
