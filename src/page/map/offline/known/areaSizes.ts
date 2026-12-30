import { guessSizes } from './areaSize'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { Remembered } from './Remembered'

// About how large places are. What is on the phone already is not counted, so another map there means another size.
export const areaSizes = new Remembered(guessSizes, ({ id }) =>
  [
    id,
    ...offlineMaps
      .now()
      .maps.filter(({ isWhole }) => isWhole)
      .map((map) => map.id),
  ].join(),
)
