import type { ReactElement } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import { Item } from '@/components/settings/Item'
import { FormFoot, leaveField, Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { deficitBlock, isMoving, isTooLightToLose } from '@/rules/energy/goal'
import type { TargetBody } from '@/rules/energy/targets'
import { DailyNumbers } from './numbers/DailyNumbers'
import { GoalFields } from './goal/GoalFields'
import { GoalPace } from './goal/GoalPace'
import { paceProblem } from './goal/goalPlan'
import { usePlanDraft } from './usePlanDraft'
import { useSavePlan } from './useSavePlan'
import { Weekdays } from './numbers/Weekdays'

interface PlanFormProps {
  state: ReadyEnergy
  body: TargetBody
  /** the numbers of today were typed by the person */
  isTypedRow: boolean
}

// Nothing changes until the button, but for the weekdays, which save themselves.
export function PlanForm({ state, body, isTypedRow }: PlanFormProps): ReactElement {
  const { t } = useApp()
  const draft = usePlanDraft(state, body, isTypedRow)
  const { goal: form, plan, now } = draft
  const { goal } = form
  const { saving, save } = useSavePlan(state)
  const block = deficitBlock(body)
  const problem = block ? null : paceProblem(goal, now)
  const isWrong = !!problem || isTooLightToLose(goal, body.heightCm)
  const hasPace = isMoving(goal.kind) && !(block && goal.kind === 'lose')
  const isOnTheWay = goal.kind !== 'maintain' && !plan.reached && !block
  const leftKg = isOnTheWay && goal.targetKg !== null ? goal.targetKg - body.weightKg : null

  return (
    <>
      <GoalFields draft={form} heightCm={body.heightCm} block={block}>
        {hasPace && <GoalPace draft={form} plan={plan} problem={problem} leftKg={leftKg} today={state.today} />}
      </GoalFields>
      {block && <p className="muted small -mt-4 mb-6">{t(`you.goal.block.${block}.why`)}</p>}
      <DailyNumbers draft={draft} problem={problem} hasPace={hasPace} />
      <Section>
        <Weekdays energy={state.current?.energy} />
        <Item>
          <Row title={t('you.how')} chevron href="/settings/how" />
        </Item>
        <Item>
          <Row title={t('you.history')} chevron href="/settings/history" />
        </Item>
      </Section>
      {draft.isChanged && (
        <FormFoot>
          <button
            type="button"
            className="btn primary"
            disabled={saving}
            onClick={() => (isWrong ? leaveField() : void save(draft))}
          >
            {t('you.save')}
          </button>
        </FormFoot>
      )}
    </>
  )
}
