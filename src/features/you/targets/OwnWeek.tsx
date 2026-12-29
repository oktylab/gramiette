import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { MOST_KCAL_OFF } from '@/config/settings/dayTargets'
import { useApp } from '@/page/app/useApp'
import { sum } from '@/domain/numbers'
import { cap } from '@/page/format/cap'
import { dayName } from '@/page/format/dayName'
import { balanceWeek, weekDeltas } from '@/rules/energy/dayTargets'
import { EnergyStep } from './EnergyStep'
import { useTrainingDays } from './useTrainingDays'

const EVEN = [0, 0, 0, 0, 0, 0, 0]

// More or less than the target, for each day of the week by itself.
export function OwnWeek({ energy }: { energy: number }): ReactElement {
  const { t, fmt } = useApp()
  const { conf, set } = useTrainingDays()
  const { perDay = EVEN } = conf
  const deltas = weekDeltas(conf, energy)
  return (
    <>
      <div className="sect-b mt-4">
        {fmt.weekdays.map((day) => (
          <EnergyStep
            key={day}
            title={cap(dayName(fmt, day, 'long'))}
            aside={fmt.energy(energy + (deltas[day] ?? 0))}
            kcal={perDay[day] ?? 0}
            least={-MOST_KCAL_OFF}
            most={MOST_KCAL_OFF}
            onChange={(kcal) => set({ perDay: perDay.map((was, index) => (index === day ? (kcal ?? 0) : was)) })}
          />
        ))}
        <Item>
          <Row title={t('you.training.off')} value={<span className="num">{fmt.energy(sum(deltas))}</span>} />
        </Item>
      </div>
      {sum(perDay) !== 0 && (
        <button type="button" className="btn mt-4" onClick={() => set({ perDay: balanceWeek(perDay) })}>
          {t('you.training.balance')}
        </button>
      )}
    </>
  )
}
