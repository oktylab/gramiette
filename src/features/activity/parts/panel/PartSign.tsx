import type { ReactElement } from 'react'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import type { PartIs } from '@/rules/activity/partsOf'
import { SIGN } from './PartSign.const'

// How it is drawn on the map, small: what somebody saw there they find here, and what they choose here they get there.
export function PartSign({ is }: { is: PartIs }): ReactElement {
  const { along, stop } = useWayInk()
  const [start, middle, finish] = along
  return (
    <svg className="part-sign" viewBox="0 0 44 28" aria-hidden="true">
      {is === 'unsure' && (
        <>
          <circle className="part-doubt" cx="22" cy="14" r="12.5" />
          {SIGN.dots.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2" fill={middle} />
          ))}
        </>
      )}
      {(is === 'gone' || is === 'stop') && <path d={SIGN.way} stroke={middle} />}
      {is === 'stop' && <circle cx="22" cy="14" r="7.5" fill={stop} />}
      {(is === 'straight' || is === 'break') && (
        <>
          <path d={SIGN.before} stroke={start} />
          <path d={SIGN.after} stroke={finish} />
        </>
      )}
      {is === 'straight' && <path d={SIGN.over} stroke={middle} strokeDasharray="3 6.4" strokeWidth="4" />}
    </svg>
  )
}
