import type { ReactElement } from 'react'
import { PaceLines } from '@/components/energy/PaceLines'
import { Fold, Item, Row, Section } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { verdictReason } from '@/features/progress'
import { type GoalPlan, wayOf } from '@/features/you/plan/goalPlan'
import type { PlanDraft } from '@/features/you/plan/usePlanDraft'
import { type App, useApp } from '@/page/app/useApp'
import type { OwnPaceProblem } from '@/rules/energy/plan/ownPace'
import { ruledTargets } from '@/rules/energy/targets/macroTargets'
import { macroKcal } from '@/rules/energy/targets/split'
import { DailyNumber } from './DailyNumber'
import { MAIN_TARGETS, MORE_TARGETS } from './targetField'
import { TargetRow } from './TargetRow'

const ROUNDING = 20

const WAITS = ['learning', 'settling', 'water']

interface DailyNumbersProps {
  draft: PlanDraft
  problem: OwnPaceProblem | null
  hasPace: boolean
}

type Words = Pick<App, 't' | 'fmt' | 'user'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goalNotes(plan: GoalPlan, state: ReadyEnergy, words: Words): string[] {
  const { t } = words
  const { stop } = plan
  const notes = [
    fromToday(plan, words),
    reasonOf(plan, state, words),
    stop && stop.by !== 'underweight' && t(`progress.note.${stop.by}.why`),
  ].filter((note) => typeof note === 'string')
  return [...new Set(notes)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fromToday({ energy, planned, because }: GoalPlan, { t, fmt }: Words): string | null {
  if (energy === planned.energy) return null
  const now = fmt.energy(energy)
  return because === 'step'
    ? t('progress.step.why', { now, goal: fmt.energy(planned.energy) })
    : t('you.goal.later', { v: fmt.energy(planned.energy) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reasonOf({ because, plan, reached, saved }: GoalPlan, state: ReadyEnergy, words: Words): string | null {
  const { t, fmt, user } = words
  switch (because) {
    case 'step':
      return null
    case 'limit':
      return plan.limit && t(`progress.note.${plan.limit}.why`)
    case 'plan':
      return reached ? t('you.goal.reached') : null
    case 'keep': {
      if (!saved && !WAITS.includes(state.advice.verdict)) return null
      const few = state.advice.notes.find((note) => note === 'fewDays' || note === 'fewWeighIns')
      return verdictReason(state, t, fmt, user) ?? (few ? t(`progress.note.${few}.why`) : null)
    }
  }
}
