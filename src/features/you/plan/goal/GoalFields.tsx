import type { ReactElement } from 'react'
import { WeightField } from '@/components/body/WeightField'
import { leastWeight } from '@/components/goal/leastWeight'
import { Item } from '@/components/settings/Item'
import { Section, SelectRow } from '@/components/ui'
import type { DeficitBlock } from '@/domain/energy'
import { GOAL_KINDS } from '@/domain/goals'
import { NumberFieldRow } from '@/features/you/setting/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { isTooLightToLose } from '@/rules/energy/goal'
import { HoldRange } from '@/features/you/plan/numbers/HoldRange'
import type { GoalDraftForm } from './useGoalDraft'
import { least, most } from './GoalFields.const'

interface GoalFieldsProps {
  draft: GoalDraftForm
  heightCm: number
  /** why losing weight is not offered to this person */
  block: DeficitBlock | null
}

export function GoalFields({ draft, heightCm, block }: GoalFieldsProps): ReactElement {
  const { t, fmt } = useApp()
  const { goal, savedKind } = draft
  const kinds = GOAL_KINDS.filter((kind) => !block || kind === 'maintain' || kind === 'gain' || kind === savedKind)
  const whole = (kg: number): string => `${fmt.num(fmt.weightValue(kg), 0)} ${fmt.weightUnit}`
  return (
    <Section className="mt-4">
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
        optional
        value={goal.targetKg}
        min={least}
        max={most}
        limits={[whole(least), whole(most)]}
        live
        note={
          isTooLightToLose(goal, heightCm) ? t('goal.weight.least.error', { v: leastWeight(heightCm, fmt) }) : undefined
        }
        onSave={draft.setWeight}
        field={(kg, type) => <WeightField label={t('goal.weight')} kg={kg} onChange={type} />}
      />
      {goal.kind === 'maintain' && <HoldRange />}
    </Section>
  )
}
