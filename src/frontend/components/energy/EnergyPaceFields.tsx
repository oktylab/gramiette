import type { OwnPace } from '@/shared/schemas/energy/goals'
import { type ReactElement, useState } from 'react'
import { UiDatePill, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import { PACE, NO_OWN_PACE } from '@/shared/config/energy/pace'
import { addDays } from '@/shared/utils/days'
import { kgToLb, lbToKg } from '@/shared/utils/units'
import { useApp } from '@/frontend/hooks/app/useApp'
import { paceTowards } from '@/frontend/utils/energy/energyOwnPace'
import { energyArrivalDay } from '@/frontend/utils/energy/energyArrivalDay'
import { EnergyPaceLines } from './EnergyPaceLines'
import { EnergyPaceNumber } from './EnergyPaceNumber'
import { type EnergyPaceShown, wayEnd } from '@/frontend/utils/energy/energyPaceWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyPaceFieldsProps extends EnergyPaceShown {
  hasKcal: boolean
  onChange: (own: OwnPace) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyPaceFields({
  goal,
  way,
  problem,
  leftKg,
  today,
  hasKcal,
  onChange,
}: EnergyPaceFieldsProps): ReactElement {
  const app = useApp()
  const { t, fmt, user } = app
  const isImperial = user.unitSystem === 'imperial'
  const [isTyping, setIsTyping] = useState(false)

  function setWeek(typed: number): void {
    const kg = isImperial ? lbToKg(typed) : typed
    onChange({ ...NO_OWN_PACE, kgPerWeek: goal.kind === 'gain' ? kg : -kg })
  }

  return (
    <>
      <EnergyPaceNumber
        label={t('goal.week')}
        unit={fmt.weightUnit}
        value={Math.abs(isImperial ? kgToLb(way.kgPerWeek) : way.kgPerWeek)}
        digits={2}
        step={isImperial ? 0.1 : 0.05}
        onEditing={setIsTyping}
        onChange={setWeek}
      />
      {leftKg !== null && (
        <UiRowFrame look="field">
          <UiRowPart look="label">{t('goal.reached')}</UiRowPart>
          <UiDatePill
            label={t('goal.reached')}
            value={goal.reachOn ?? way.date ?? ''}
            min={addDays(today, 1)}
            format={(day) => (day ? energyArrivalDay(day, today, fmt) : wayEnd(way, today, app))}
            onChange={(day) => onChange(paceTowards(day, leftKg, today))}
          />
        </UiRowFrame>
      )}
      {hasKcal && (
        <EnergyPaceNumber
          label={t('goal.day')}
          unit={fmt.energyUnit}
          value={fmt.energyValue(way.kcal)}
          digits={0}
          step={PACE.step[user.energyUnit]}
          onEditing={setIsTyping}
          onChange={(typed) => onChange({ ...NO_OWN_PACE, kcalPerDay: Math.round(typed / fmt.energyValue(1)) })}
        />
      )}
      <EnergyPaceLines way={way} problem={isTyping ? null : problem} today={today} />
    </>
  )
}
