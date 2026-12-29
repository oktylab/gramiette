import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import type { Kilometre } from '@/rules/activity/kilometres'

// The pace of the whole says it already for one.
export const LEAST_ROWS = 2

interface KilometreRowsProps {
  rows: Kilometre[]
  /** the one that stands out on the map */
  chosen?: number | null
  onChoose?: (i: number) => void
}

// A row for each kilometre, the longer its bar the faster it was.
export function KilometreRows({ rows, chosen = null, onChoose }: KilometreRowsProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { unit, unitM } = useWay()
  if (rows.length < LEAST_ROWS) return null
  const fastest = Math.min(...rows.map(({ secondsPerKm }) => secondsPerKm))
  return (
    <div className="num">
      <h2 className="act-h">{t('act.perKm', { unit })}</h2>
      {rows.map(({ metres, secondsPerKm }, i) => {
        const isWhole = metres >= unitM - 1
        return (
          <button
            key={i}
            type="button"
            className={i === chosen ? 'act-km on' : 'act-km'}
            aria-pressed={onChoose ? i === chosen : undefined}
            disabled={!onChoose}
            onClick={() => onChoose?.(i)}
          >
            <span>{isWhole ? i + 1 : fmt.num(metres / unitM, 1)}</span>
            <span className="act-bar">
              <i style={{ width: `${(fastest / secondsPerKm) * 100}%` }} />
            </span>
            <b>{clockText((secondsPerKm * unitM) / 1000)}</b>
          </button>
        )
      })}
    </div>
  )
}
