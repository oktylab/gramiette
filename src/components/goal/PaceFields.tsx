import { type ReactElement, useState } from 'react'
import { DatePill } from '@/components/ui'
import { addDays } from '@/domain/days'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import { kgToLb, lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import { paceTowards, type SavedGoal } from '@/rules/energy/ownPace'
import { arrivalDay } from './arrivalDay'
import { PaceLines } from './PaceLines'
import { PaceNumber } from './PaceNumber'
import type { PaceWay } from './paceWay'
import { wayEnd } from './wayText'
import { ENERGY_STEP } from '@/config/goals'
import { WEEK_STEP } from './PaceFields.const'

export interface PaceFieldsProps {
  goal: SavedGoal
  /** what the goal comes to */
  way: PaceWay
  problem: OwnPaceProblem | null
  /** from the weight now to the goal weight, below 0 when losing; null without one, and then there is no day to set */
  leftKg: number | null
  today: string
  /** false where the calories stand elsewhere on the page */
  hasKcal?: boolean
  onSet: (own: OwnPace) => void
}

// Three sides of one plan: any of them can be set, and the other two follow.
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
  // 1600 begins with a 1: what is typed is judged once the field is left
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
