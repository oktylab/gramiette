import type { ReactElement } from 'react'
import { EnergyPaceNumber } from '@/frontend/components/energy/EnergyPaceNumber'
import { UiRow, UiSheet, UiButton, UiPanel } from '@/frontend/components/ui'
import { PACE } from '@/shared/config/energy/pace'
import { MOST_KCAL_OFF } from '@/shared/config/settings/needs'
import { clamp, sum } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { signed } from '@/frontend/utils/format/formatAmountText'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { dayName } from '@/frontend/services/clock/clockDays'
import { balanceWeek, weekDeltas } from '@/shared/calculations/energy/dayTargets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouWeekSheetProps {
  amounts: readonly number[]
  energy: number
  onChange: (amounts: number[]) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouWeekSheet({ amounts, energy, onChange, onClose }: YouWeekSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const deltas = weekDeltas(amounts, energy)

  function set(day: number, kcal: number): void {
    const off = clamp(Math.round(kcal - energy), -MOST_KCAL_OFF, MOST_KCAL_OFF)
    onChange(amounts.map((was, index) => (index === day ? off : was)))
  }

  return (
    <UiSheet isOpen onClose={onClose} title={t('you.plan.week')}>
      <UiPanel>
        {fmt.weekdays.map((day) => (
          <EnergyPaceNumber
            key={day}
            label={formatCap(dayName(fmt, day, 'long'))}
            unit={fmt.energyUnit}
            value={fmt.energyValue(energy + (deltas[day] ?? 0))}
            digits={0}
            step={PACE.step[user.energyUnit]}
            onChange={(typed) => set(day, typed / fmt.energyValue(1))}
          />
        ))}
        <div>
          <UiRow
            title={t('you.plan.week.off')}
            value={<span className="tabular-nums">{signed(Math.round(sum(deltas)), fmt.energy)}</span>}
          />
        </div>
      </UiPanel>
      {sum(amounts) !== 0 && (
        <UiButton space={4} onClick={() => onChange(balanceWeek(amounts))}>
          {t('you.plan.week.balance')}
        </UiButton>
      )}
    </UiSheet>
  )
}
