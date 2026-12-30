import type { ReactElement, ReactNode } from 'react'
import { WeightField } from '@/components/body/WeightField'
import { leastWeight } from '@/components/energy/leastWeight'
import { Item, Section, SelectRow } from '@/components/ui'
import { ASKED } from '@/config/body'
import type { DeficitBlock } from '@/domain/energy'
import { GOAL_KINDS } from '@/domain/goals'
import { useApp } from '@/page/app/useApp'
import { isTooLightToLose } from '@/rules/energy/plan/goal'
import { HoldRange } from './HoldRange'
import { NumberFieldRow } from './NumberFieldRow'
import type { GoalDraftForm } from './useGoalDraft'

const { least, most } = ASKED.weightKg

interface GoalFieldsProps {
  draft: GoalDraftForm
  heightCm: number
  block: DeficitBlock | null
  children: ReactNode
}

export function GoalFields({ draft, heightCm, block, children }: GoalFieldsProps): ReactElement {
  const { t, fmt } = useApp()
  const { goal, savedKind } = draft
  const kinds = GOAL_KINDS.filter((kind) => !block || kind === 'maintain' || kind === 'gain' || kind === savedKind)
  const whole = (kg: number): string => `${fmt.num(fmt.weightValue(kg), 0)} ${fmt.weightUnit}`
  return (
    <Section>
      <Item id="kind">
        <SelectRow
          title={t('you.goal')}
          value={goal.kind}
          options={kinds.map((value) => ({ value, label: t(`you.goal.${value}`) }))}
          onChange={draft.setKind}
        />
      </Item>
      <NumberFieldRow
        id="targetKg"
        title={t('goal.weight')}
        value={goal.targetKg}
        min={least}
        max={most}
        limits={[whole(least), whole(most)]}
        note={
          isTooLightToLose(goal, heightCm) ? t('goal.weight.least.error', { v: leastWeight(heightCm, fmt) }) : undefined
        }
        onSave={draft.setWeight}
        field={(kg, type) => <WeightField label={t('goal.weight')} kg={kg} onChange={type} />}
      />
      {goal.kind === 'maintain' && <HoldRange />}
      {children}
    </Section>
  )
}
