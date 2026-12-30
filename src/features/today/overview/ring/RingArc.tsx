import type { ReactElement } from 'react'
import { MACRO_COLOR } from '@/components/food/item/macros'
import type { Arc } from './arc'
import { dash } from './dash'
import { GAP } from './RingArc.const'
import { CIRCLE } from './RingArc.const'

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
