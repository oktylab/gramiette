import type { ReactElement } from 'react'
import { MACRO_COLOR } from '@/components/nutrients/macros'
import { type Arc, dash, GAP, RADIUS, RIM } from './arcs'

const CIRCLE = { cx: 50, cy: 50, r: RADIUS, strokeWidth: RIM }

export function RingArc({ arc: { is, code, from, length, cut } }: { arc: Arc }): ReactElement {
  return (
    <>
      <circle
        {...CIRCLE}
        className={`arc ${is}`}
        style={{ ...(code && { '--c': MACRO_COLOR[code] }), ...dash(from, length) }}
      />
      {cut !== undefined && <circle {...CIRCLE} className="arc cut" style={dash(from + length * cut, GAP)} />}
    </>
  )
}
