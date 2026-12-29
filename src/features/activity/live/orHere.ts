import type { Fixes } from '@/domain/activity'
import type { Recorded } from '@/page/recording/Recorder'
import { whereabouts } from '@/page/recording/Whereabouts'

// Metres that the dot may be off when the phone does not say.
const FAR_OFF_M = 100

// An activity that was over before the first place came: it was where the dot of the map stood. A phone that may not say
// where it is only remembers a place from before, which is not kept.
export function orHere({ fixes, isOff }: Pick<Recorded, 'fixes' | 'isOff'>): Fixes {
  const { place, acc } = whereabouts.now()
  if (fixes.t.length || isOff || !place) return fixes
  return {
    t: [0],
    lat: [place.lat],
    lon: [place.lon],
    h: [null],
    acc: [acc ?? FAR_OFF_M],
    air: [null],
    speed: [null],
    after: [],
  }
}
