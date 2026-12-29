import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Section, SelectRow } from '@/components/ui'
import { LIFE_STAGES } from '@/domain/person'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { EverydayRow } from './EverydayRow'
import { RestingEnergy } from './RestingEnergy'
import { TrainingRow } from './TrainingRow'
import { useActivityPerson } from './useActivityPerson'

export function ActivityFacts(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const person = useActivityPerson()
  const canCarry = user.sex !== 'male' || user.lifeStage !== 'none'
  return (
    <Section>
      <EverydayRow person={person} />
      <TrainingRow person={person} />
      <RestingEnergy />
      {canCarry && (
        <Item id="life">
          <SelectRow
            title={t('you.life')}
            value={user.lifeStage}
            options={LIFE_STAGES.map((value) => ({ value, label: t(`you.life.${value}`) }))}
            onChange={(lifeStage) => void save({ lifeStage })}
          />
        </Item>
      )}
    </Section>
  )
}
