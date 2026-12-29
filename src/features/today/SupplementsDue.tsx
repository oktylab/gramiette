import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useApp } from '@/page/app/useApp'
import { DoseRow } from './DoseRow'
import { type Dose, dosesByTime, keyOf } from './dosesByTime'
import { useDoses } from './useDoses'

interface Props {
  date: string
  items: StackItem[]
}

export function SupplementsDue({ date, items }: Props): ReactElement | null {
  const { t } = useApp()
  const { take, untake } = useDoses(date)
  const times = dosesByTime(items)
  const stored = times.flatMap(({ doses }) => doses.filter(({ taken }) => taken).map(keyOf))
  const [taken, tap] = useAtOnce(stored)
  function toggle(dose: Dose): void {
    const key = keyOf(dose)
    if (taken.includes(key))
      tap(
        taken.filter((other) => other !== key),
        key,
        () => untake(dose),
      )
    else tap([...taken, key], key, () => take([dose]))
  }
  const takeAll = (time: string, doses: Dose[]): void => tap([...taken, ...doses.map(keyOf)], time, () => take(doses))
  if (!times.length) return null
  return (
    <section className="sect-b">
      {times.map(({ time, doses }) => {
        const open = doses.filter((dose) => !taken.includes(keyOf(dose)))
        return (
          <div key={time} className="meal">
            <div className="meal-h">
              <Link className="meal-n" href="/supplements">
                {t('today.supplements')} <small className="num">{time}</small>
                <Icon name="chevronRight" />
              </Link>
              {open.length > 1 && (
                <button type="button" className="btn xs" onClick={() => takeAll(time, open)}>
                  {t('today.takeAll')}
                </button>
              )}
            </div>
            {doses.map((dose) => (
              <DoseRow
                key={dose.item.id}
                dose={dose}
                isTaken={taken.includes(keyOf(dose))}
                onToggle={() => toggle(dose)}
              />
            ))}
          </div>
        )
      })}
    </section>
  )
}
