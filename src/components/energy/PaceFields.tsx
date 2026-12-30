import { type ReactElement, useState } from 'react'
import { DatePill } from '@/components/ui'
import { ENERGY_STEP } from '@/config/goals'
import { addDays } from '@/domain/days'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import { kgToLb, lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'
import { type OwnPaceProblem, paceTowards, type SavedGoal } from '@/rules/energy/plan/ownPace'
import { arrivalDay } from './arrivalDay'
import { PaceLines } from './PaceLines'
import { PaceNumber } from './PaceNumber'
import { type PaceWay, wayEnd } from './paceWay'

const WEEK_STEP = { metric: 0.05, imperial: 0.1 }

export interface PaceFieldsProps {
  goal: SavedGoal
  way: PaceWay
  problem: OwnPaceProblem | null
  leftKg: number | null
  today: string
  hasKcal?: boolean
  onSet: (own: OwnPace) => void
}

export function PaceFields({
  goal,
  way,
  problem,
  leftKg,
  today,
  hasKcal = true,
  onSet,
}: PaceFieldsProps): ReactElement {
  const app = useApp()
  const { t, fmt, user } = app
  const isImperial = user.unitSystem === 'imperial'
  const [isTyping, setTyping] = useState(false)

  function setWeek(typed: number): void {
    const kg = isImperial ? lbToKg(typed) : typed
    onSet({ ...NO_OWN_PACE, kgPerWeek: goal.kind === 'gain' ? kg : -kg })
  }

  return (
    <>
      <PaceNumber
        label={t('goal.week')}
        unit={fmt.weightUnit}
        value={Math.abs(isImperial ? kgToLb(way.kgPerWeek) : way.kgPerWeek)}
        digits={2}
        step={WEEK_STEP[user.unitSystem]}
        onTyping={setTyping}
        onChange={setWeek}
      />
      {leftKg !== null && (
        <div className="lrow">
          <span className="lrow-m lrow-t">{t('goal.reached')}</span>
          <DatePill
            label={t('goal.reached')}
            value={goal.reachOn ?? way.date ?? ''}
            min={addDays(today, 1)}
            format={(day) => (day ? arrivalDay(day, today, fmt) : wayEnd(way, today, app))}
            onChange={(day) => onSet(paceTowards(day, leftKg, today))}
          />
        </div>
      )}
      {hasKcal && (
        <PaceNumber
          label={t('goal.day')}
          unit={fmt.energyUnit}
          value={fmt.energyValue(way.kcal)}
          digits={0}
          step={ENERGY_STEP[user.energyUnit]}
          onTyping={setTyping}
          onChange={(typed) => onSet({ ...NO_OWN_PACE, kcalPerDay: Math.round(typed / fmt.energyValue(1)) })}
        />
      )}
      <PaceLines way={way} problem={isTyping ? null : problem} today={today} />
    </>
  )
}
