import type { Correction } from '@/domain/activity'
import type { WayTouch } from '@/features/activity/map/mapView'
import type { Handles } from '@/features/activity/map/way/points/pointHandles'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Place } from '@/rules/activity/distance'
import type { Part } from '@/rules/activity/partsOf'
import { type Chosen, ofNext, ofPart, ofPoint, ofTap } from './chosen'
import { corrected, withPoint } from './corrected'
import { handlesOf } from './handlesOf'
import { nearestStep } from './nearestStep'
import { partAt } from './partAt'
import type { Corrections } from './useCorrections'
import type { SavedWay } from './useParts'
import { type Steps, useSteps } from './useSteps'

export interface Correcting extends Steps {
  part: Part | null
  handles: Handles | null
  touch: WayTouch
  choose: (part: Part) => void
  /** to the part or the point before or after; null at the end */
  back: (() => void) | null
  on: (() => void) | null
  trim: (stretch: Stretch) => void
  say: (is: Correction['is']) => void
  takePoint: () => void
  removePoint: () => void
  startPutting: () => void
}

// One stretch of the way, or one point in it, is looked at and put right.
export function useCorrecting(way: SavedWay | null, { add }: Pick<Corrections, 'add'>): Correcting {
  const { choose: setChosen, ...steps } = useSteps(way)
  const { chosen } = steps
  const last = (way?.fixes.t.length ?? 1) - 1
  const { stretch = null, point = null } = chosen ?? {}
  const handles = way && stretch && point !== null ? handlesOf(way, stretch, point) : null
  const [before, after] = way && chosen ? [ofNext(way, chosen, -1), ofNext(way, chosen, 1)] : [null, null]

  // both only while a stretch is open
  const withChosen = (act: (now: Chosen, on: SavedWay) => void) => (): void => {
    if (chosen && way) act(chosen, way)
  }
  const put = (place: Place): void =>
    withChosen((now, { at }) => {
      if (now.point === null) return
      add(withPoint(at, nearestStep(at, now.point), last, place))
      setChosen({ ...now, isPutting: false })
    })()

  return {
    ...steps,
    part: way && stretch && partAt(way.parts, stretch),
    handles,
    touch: {
      tapped: (id, isPoint, place) => {
        if (chosen?.isPutting) put(place)
        else if (way && id !== null) setChosen(ofTap(way, id, isPoint, chosen))
      },
      put,
    },
    choose: (part) => way && setChosen(ofPart(way, part)),
    back: before && (() => setChosen(before)),
    on: after && (() => setChosen(after)),
    trim: (next) => chosen && setChosen({ ...chosen, stretch: next }),
    say: (is) => stretch && add(corrected({ ...stretch, is, last })),
    takePoint: withChosen((now, on) => {
      const middle = Math.round((now.stretch.from + now.stretch.to) / 2)
      setChosen(ofPoint(on, nearestStep(on.at, middle), now))
    }),
    removePoint: withChosen((now, on) => {
      if (now.point === null) return
      add(withPoint(on.at, nearestStep(on.at, now.point), last))
      setChosen(after ?? before ?? now)
    }),
    startPutting: withChosen((now) => setChosen({ ...now, isPutting: !now.isPutting })),
  }
}
