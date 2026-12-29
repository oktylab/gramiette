import { useEffect, useState } from 'react'
import type { Area } from '@/page/map/offline/area'
import { guessSizes, type Sizes } from '@/page/map/offline/areaSize'

// About how large each layer of a place is. Null until it is known, and without a network.
export function useGuess(area: Area): Sizes | null {
  const [sizes, setSizes] = useState<{ id: string; of: Sizes } | null>(null)
  useEffect(() => {
    let isOpen = true
    void guessSizes(area).then(
      (of) => isOpen && setSizes({ id: area.id, of }),
      () => null,
    )
    return () => {
      isOpen = false
    }
  }, [area])
  return sizes?.id === area.id ? sizes.of : null
}
