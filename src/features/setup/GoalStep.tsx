import type { ReactNode } from 'react'
import { WeightField } from '@/components/body/WeightField'
import type { DeficitBlock } from '@/domain/energy'
import type { GoalKind } from '@/domain/goals'
import { useApp } from '@/page/app/useApp'
import { isMoving } from '@/rules/energy/goal'
import { Choices } from './Choices'
import { type Draft, isTooLight, type Problem, type SetDraft, withKind } from './draft'
import { FactLine } from './FactLine'
import { goalWeightError } from './goalWeightError'
import { StepView } from './StepView'

interface Props {
  draft: Draft
  set: SetDraft
  /** why losing weight is not offered */
  block: DeficitBlock | null
  problem: Problem | null
}

const ALL: GoalKind[] = ['lose', 'maintain', 'gain', 'recomp']
const WITHOUT_LOSING: GoalKind[] = ['maintain', 'gain']

export function GoalStep({ draft, set, block, problem }: Props): ReactNode {
  const app = useApp()
  const { t } = app
  const { goal, targetKg } = draft
  const offered = block ? WITHOUT_LOSING : ALL
  return (
    <StepView title={t('setup.goal')}>
      <Choices
        label={t('setup.goal')}
        options={offered.map((value) => ({ value, label: t(`setup.goal.${value}`) }))}
        value={goal}
        onChange={(next) => set(withKind(draft, next))}
      />
      {goal && isMoving(goal) && (
        <FactLine
          field="targetKg"
          label={t('goal.weight')}
          error={problem ? goalWeightError(draft, app) : undefined}
          note={isTooLight(draft) ? goalWeightError(draft, app) : undefined}
        >
          <WeightField label={t('goal.weight')} kg={targetKg} onChange={(kg) => set({ targetKg: kg })} />
        </FactLine>
      )}
      {block && <p className="text-label-2">{t(`setup.block.${block}.why`)}</p>}
    </StepView>
  )
}
