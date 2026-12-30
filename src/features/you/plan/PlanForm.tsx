import type { ReactElement } from 'react'
import { FormFoot, Item, leaveField, Row, Section } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { targets, type TargetsInput } from '@/contracts/targets'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { DailyNumbers } from '@/features/you/targets/DailyNumbers'
import { Weekdays } from '@/features/you/week/Weekdays'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { deficitBlock, isMoving, isTooLightToLose } from '@/rules/energy/plan/goal'
import type { TargetBody } from '@/rules/energy/targets/macroTargets'
import { type GoalDraft, savedGoal } from './goalDraft'
import { GoalFields } from './GoalFields'
import { GoalPace } from './GoalPace'
import { paceProblem } from './goalPlan'
import { type PlanDraft, usePlanDraft } from './usePlanDraft'

interface PlanFormProps {
  state: ReadyEnergy
  body: TargetBody
  isTypedRow: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface SavePlan {
  saving: boolean
  save: (draft: PlanDraft) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useSavePlan({ goal: before, current, today }: ReadyEnergy): SavePlan {
  const { t, user } = useApp()
  const change = useChange()
  const savePrefs = usePrefs()
  const { saving, save } = useSave()
  const { ownTargets } = user.settings

  async function put(
    goal: GoalDraft,
    own: OwnTargets,
    numbers: MacroTargets | null,
    source?: TargetsInput['source'],
  ): Promise<void> {
    await ask(goals.save, { query: { date: today }, body: goal })
    await savePrefs({ settings: { ownTargets: own } })
    if (numbers) await ask(targets.save, { body: { effectiveFrom: today, targets: numbers, source } })
  }

  return {
    saving,
    save: ({ goal, own, numbers, plan }) =>
      save(async () => {
        await change({
          changed: goals,
          work: () => put(goal.goal, own, numbers, plan.saved && current ? undefined : 'plan'),
          done: t('you.plan.changed'),
          undo: before ? () => put(savedGoal({ goal: before }), ownTargets, current) : undefined,
        })
      }),
  }
}
