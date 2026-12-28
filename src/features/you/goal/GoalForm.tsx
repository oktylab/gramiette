import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { FormFoot, leaveField, Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { deficitBlock, isMoving, isTooLightToLose } from '@/rules/energy/goal'
import type { TargetBody } from '@/rules/energy/targets'
import { GoalFields } from './GoalFields'
import { GoalNumber } from './GoalNumber'
import { goalNotes } from './goalNotes'
import { GoalPace } from './GoalPace'
import { paceProblem, planGoal } from './goalPlan'
import { useGoalDraft } from './useGoalDraft'
import { useSaveGoal } from './useSaveGoal'

// Nothing changes until the button.
export function GoalForm({ state, body }: { state: ReadyEnergy; body: TargetBody }): ReactElement {
  const app = useApp()
  const { t, user } = app
  const cfg = energyConfig(user.settings.energyModel)
  const draft = useGoalDraft(state, body)
  const plan = planGoal(draft.goal, body, state, cfg)
  const { saving, save } = useSaveGoal(state)
  const block = deficitBlock(body)
  const { kind, targetKg } = draft.goal
  const problem = block ? null : paceProblem(draft.goal, body, state, cfg)
  const isWrong = !!problem || isTooLightToLose(draft.goal, body.heightCm)
  const hasPace = isMoving(kind) && !(block && kind === 'lose')
  const isOnTheWay = kind !== 'maintain' && targetKg !== null && !plan.reached && !block
  // with the goal as it is, a new number waits for the check-in: that is where it is taken
  const isUnchanged = !!state.goal && plan.saved && state.current?.energy !== undefined

  return (
    <>
      <GoalNumber
        plan={plan}
        hasPace={hasPace}
        isOnTheWay={isOnTheWay}
        notes={goalNotes(plan, state, app)}
        today={state.today}
      />
      <GoalFields draft={draft} heightCm={body.heightCm} block={block} />
      {hasPace && (
        <GoalPace
          draft={draft}
          plan={plan}
          problem={problem}
          leftKg={isOnTheWay ? targetKg - body.weightKg : null}
          today={state.today}
        />
      )}
      {block && <p className="muted small -mt-4 mb-6">{t(`you.goal.block.${block}.why`)}</p>}
      <Section>
        <Row title={t('you.how')} chevron href="/settings/how" />
      </Section>
      {!isUnchanged && (
        <FormFoot>
          <button
            type="button"
            className="btn primary"
            disabled={saving}
            onClick={() => (isWrong ? leaveField() : void save(draft.goal, plan.targets))}
          >
            {t('you.save')}
          </button>
        </FormFoot>
      )}
    </>
  )
}
