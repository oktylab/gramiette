import type { ReactElement } from 'react'
import { useEnergy } from '@/components/energy/useEnergy'
import { Item, Section, SelectRow } from '@/components/ui'
import { LIFE_STAGES } from '@/domain/person'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { type Person, personOf } from '@/rules/energy/burn/person'
import { EverydayRow } from './EverydayRow'
import { RestingEnergy } from './RestingEnergy'
import { TrainingRow } from './TrainingRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useActivityPerson(): Person | null {
  const { user } = useApp()
  const state = useEnergy()
  if (!state.ready) return null
  const { person } = personOf(user, state.body.trendKg, state.today, { recorded: state.burn.recorded })
  return person && { ...person, measuredRestingKcal: state.burn.resting.kcal }
}
