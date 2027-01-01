import type { ReactElement } from 'react'
import { UiFormFoot, UiSection, UiButton, UiRowBox } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { YouDailyNumbers } from '@/frontend/features/you/components/plan/YouDailyNumbers'
import { YouWeekdays } from '@/frontend/features/you/components/plan/YouWeekdays'
import { useApp } from '@/frontend/hooks/app/useApp'
import { isMoving } from '@/shared/calculations/energy/goal'
import { deficitBlock, isTooLightToLose } from '@/shared/calculations/energy/lowWeight'
import type { TargetBody } from '@/shared/calculations/energy/macroTargets'
import { YouGoalFields } from './YouGoalFields'
import { energyPaceProblem } from '@/frontend/utils/energy/energyPaceProblem'
import { paceWay } from '@/frontend/utils/energy/energyPaceWay'
import { EnergyPacePicker } from '@/frontend/components/energy/EnergyPacePicker'
import { YouPageRow } from '@/frontend/features/you/components/settings/YouPageRow'
import { useYouPlanSave } from '@/frontend/features/you/hooks/useYouPlanSave'
import { useYouPlanDraft } from '@/frontend/features/you/hooks/useYouPlanDraft'
import { leaveField } from '@/frontend/services/ui/uiLeaveField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPlanFormProps {
  state: ReadyEnergy
  body: TargetBody
  isTypedRow: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPlanForm({ state, body, isTypedRow }: YouPlanFormProps): ReactElement {
  const { t } = useApp()
  const draft = useYouPlanDraft(state, body, isTypedRow)
  const { goal: form, plan, now } = draft
  const { goal } = form
  const { isSaving, save } = useYouPlanSave(state)
  const { burn, current, today } = state
  const block = deficitBlock(body)
  const problem = block
    ? null
    : energyPaceProblem(goal, { body, maintenance: burn.maintenance, burnSd: burn.sd, cfg: now.cfg }, today)
  const isWrong = !!problem || isTooLightToLose(goal, body.heightCm)
  const hasPace = isMoving(goal.kind) && !(block && goal.kind === 'lose')
  const isOnTheWay = goal.kind !== 'maintain' && !plan.reached && !block
  const leftKg = isOnTheWay && goal.targetKg !== null ? goal.targetKg - body.weightKg : null

  return (
    <>
      <YouGoalFields draft={form} heightCm={body.heightCm} block={block}>
        {hasPace && (
          <EnergyPacePicker
            goal={goal}
            way={paceWay(plan.planned.energy, plan.plan, plan)}
            problem={problem}
            leftKg={leftKg}
            today={today}
            hasKcal={false}
            onPick={(pace) => form.choosePace(pace, plan.plan.kgPerWeek)}
            onChange={form.setPace}
          />
        )}
      </YouGoalFields>
      {block && <p className="-mt-16 mb-24 text-14/1.42 text-label-2">{t(`you.goal.block.${block}.why`)}</p>}
      <YouDailyNumbers draft={draft} problem={problem} hasPace={hasPace} />
      <UiSection>
        <YouWeekdays energy={current?.energy} />
        <UiRowBox>
          <YouPageRow page="how" />
        </UiRowBox>
        <UiRowBox>
          <YouPageRow page="history" />
        </UiRowBox>
      </UiSection>
      {draft.isChanged && (
        <UiFormFoot>
          <UiButton look="primary" isOff={isSaving} onClick={() => (isWrong ? leaveField() : save(draft))}>
            {t('common.save')}
          </UiButton>
        </UiFormFoot>
      )}
    </>
  )
}
