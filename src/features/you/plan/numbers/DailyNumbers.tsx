import type { ReactElement } from 'react'
import { PaceLines } from '@/components/goal/PaceLines'
import { Item } from '@/components/settings/Item'
import { Fold, Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import { macroKcal } from '@/rules/energy/split'
import { ruledTargets } from '@/rules/energy/targets'
import { DailyNumber } from './DailyNumber'
import { goalNotes } from '@/features/you/plan/goal/goalNotes'
import { wayOf } from '@/features/you/plan/goal/goalPlan'
import { MAIN_TARGETS, MORE_TARGETS } from './targetFields'
import { TargetRow } from './TargetRow'
import type { PlanDraft } from '@/features/you/plan/usePlanDraft'
import { ROUNDING } from './DailyNumbers.const'

interface DailyNumbersProps {
  draft: PlanDraft
  /** null where the pace above says it */
  problem: OwnPaceProblem | null
  hasPace: boolean
}

// What to eat and drink a day. Each is worked out until it is typed.
export function DailyNumbers({ draft, problem, hasPace }: DailyNumbersProps): ReactElement {
  const app = useApp()
  const { t, fmt } = app
  const { plan, now, numbers } = draft
  const { state, body, cfg } = now
  const energy = numbers.energy ?? plan.energy
  const { reasons } = ruledTargets(energy, body, draft.goal.goal.kind, cfg)
  const sum = macroKcal(numbers)
  const notes = plan.saved ? [] : goalNotes(plan, state, app)
  return (
    <Section title={t('you.plan.numbers')}>
      {MAIN_TARGETS.map((field) => (
        <DailyNumber key={field} field={field} draft={draft} reasons={reasons} />
      ))}
      {Math.abs(sum - energy) >= ROUNDING && (
        <Row title={t('you.plan.sum')} value={<span className="num">{fmt.energy(sum)}</span>} />
      )}
      {!hasPace && <PaceLines way={wayOf(plan)} problem={problem} today={state.today} />}
      <Item id="more">
        <Fold isInCard title={t('you.plan.more')}>
          {MORE_TARGETS.map((field) => (
            <TargetRow
              key={field}
              field={field}
              value={numbers[field]}
              onChange={(value) => draft.setOther(field, value)}
            />
          ))}
        </Fold>
      </Item>
      {notes.map((note) => (
        <div key={note} className="lrow">
          <span className="lrow-m small muted">{note}</span>
        </div>
      ))}
    </Section>
  )
}
