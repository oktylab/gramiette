import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { type DaySwap, type DayTargets, targets } from '@/contracts/targets'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

type Kind = DayTargets['day']

interface Props {
  date: string
  kind: Kind
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A tap swaps a training day for a rest day and back.
export function DayKind({ date, kind }: Props): ReactElement {
  const { t, fmt } = useApp()
  const change = useChange()
  const swapTo = (to: DaySwap['kind']): Promise<boolean> =>
    change({ changed: targets, work: () => ask(targets.swapDay, { body: { date, kind: to } }) })
  const { training, delta, swapped } = kind
  const text = (
    <span className="num">
      {t(`today.status.${wordOf(kind)}`)}, {delta > 0 ? '+' : '−'}
      {fmt.energy(Math.abs(delta))}
    </span>
  )
  const other = training ? 'rest' : 'train'
  return (
    <div className="status">
      {training === null ? (
        <span>{text}</span>
      ) : (
        <button type="button" onClick={() => void swapTo(swapped ? null : other)}>
          {text}
          <Icon name="swap" />
        </button>
      )}
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordOf({ training, delta }: Kind): 'training' | 'rest' | 'high' | 'low' {
  if (training === null) return delta > 0 ? 'high' : 'low'
  return training ? 'training' : 'rest'
}
