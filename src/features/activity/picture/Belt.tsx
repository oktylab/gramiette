import type { ReactElement } from 'react'
import type { MillLeg } from '@/domain/activity'
import { type Hill, hill } from './hill'
import { useDrawing } from './useDrawing'

// Seconds the picture shows at least, so that the first minute does not fill it.
const LEAST_WIDE = 600
const LEAST_KMH = 12

interface Belted {
  legs: MillLeg[]
  seconds: number
}

interface BeltProps {
  now: Belted | null
  last: Belted | null
}

// The speeds of the treadmill as steps from left to right.
export function Belt({ now, last }: BeltProps): ReactElement {
  const [box, { width, height }] = useDrawing()
  const all = [now, last].flatMap((belted) => (belted ? [belted] : []))
  const wide = Math.max(LEAST_WIDE, ...all.map(({ seconds }) => seconds))
  const high = Math.max(LEAST_KMH, ...all.flatMap(({ legs }) => legs.map(({ kmh }) => kmh))) * 1.1
  const drawn = (belted: Belted | null): Hill | null =>
    belted && hill(belted.legs, belted.seconds, { x: (t) => (t / wide) * width, y: (v) => height * (1 - v / high) })
  const [was, is] = [drawn(last), drawn(now)]
  return (
    <div ref={box} className="act-belt">
      {width > 0 && height > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          {was && <path className="was" d={was.area} />}
          {is && <path className="is" d={is.area} />}
          {is && <path className="edge" d={is.edge} />}
        </svg>
      )}
    </div>
  )
}
