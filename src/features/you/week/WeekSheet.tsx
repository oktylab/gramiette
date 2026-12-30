import type { ReactElement } from 'react'
import { PaceNumber } from '@/components/energy/PaceNumber'
import { Item, Row, Sheet } from '@/components/ui'
import { ENERGY_STEP } from '@/config/goals'
import { MOST_KCAL_OFF } from '@/config/settings/needs'
import { clamp, sum } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { signed } from '@/page/format/amountText'
import { cap } from '@/page/format/cap'
import { dayName } from '@/page/format/days'
import { balanceWeek, weekDeltas } from '@/rules/energy/targets/targetsOn'

interface WeekSheetProps {
  amounts: number[]
  energy: number
  onChange: (amounts: number[]) => void
  onClose: () => void
}

export function WeekSheet({ amounts, energy, onChange, onClose }: WeekSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const deltas = weekDeltas(amounts, energy)

  function set(day: number, kcal: number): void {
    const off = clamp(Math.round(kcal - energy), -MOST_KCAL_OFF, MOST_KCAL_OFF)
    onChange(amounts.map((was, index) => (index === day ? off : was)))
  }

  return (
    <Sheet open onClose={onClose} title={t('you.plan.week')}>
      <div className="sect-b">
        {fmt.weekdays.map((day) => (
          <PaceNumber
            key={day}
            label={cap(dayName(fmt, day, 'long'))}
            unit={fmt.energyUnit}
            value={fmt.energyValue(energy + (deltas[day] ?? 0))}
            digits={0}
            step={ENERGY_STEP[user.energyUnit]}
            onChange={(typed) => set(day, typed / fmt.energyValue(1))}
          />
        ))}
        <Item>
          <Row
            title={t('you.plan.week.off')}
            value={<span className="num">{signed(Math.round(sum(deltas)), fmt.energy)}</span>}
          />
        </Item>
      </div>
      {sum(amounts) !== 0 && (
        <button type="button" className="btn mt-4" onClick={() => onChange(balanceWeek(amounts))}>
          {t('you.plan.week.balance')}
        </button>
      )}
    </Sheet>
  )
}
