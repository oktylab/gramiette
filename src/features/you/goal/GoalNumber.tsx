import type { ReactElement } from 'react'
import { MacroSplit } from '@/components/food/MacroSplit'
import { wayEnd, weightAWeek } from '@/components/goal/wayText'
import { Card } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { GoalPlan } from './goalPlan'

interface GoalNumberProps {
  plan: GoalPlan
  /** the fields of the pace say how fast and until when */
  hasPace: boolean
  /** there is a goal weight, and it is not reached */
  isOnTheWay: boolean
  notes: string[]
  today: string
}

// What the choices below come to, all from one plan.
export function GoalNumber({ plan, hasPace, isOnTheWay, notes, today }: GoalNumberProps): ReactElement {
  const app = useApp()
  const { t, fmt } = app
  const { planned } = plan
  const { kgPerWeek } = plan.plan
  return (
    <Card>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="big">{fmt.energyNum(planned.energy)}</span>
        <span className="muted">{t('you.goal.perDay', { unit: fmt.energyUnit })}</span>
      </div>
      {!hasPace && (
        <div className="num mt-3 flex flex-wrap justify-between gap-x-3">
          {kgPerWeek !== 0 && <span>{weightAWeek(kgPerWeek, app)}</span>}
          {isOnTheWay && <span>{wayEnd(plan, today, app)}</span>}
        </div>
      )}
      {notes.map((note) => (
        <p key={note} className="small muted mt-2">
          {note}
        </p>
      ))}
      <div className="mt-4">
        <MacroSplit targets={planned} />
      </div>
    </Card>
  )
}
