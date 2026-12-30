import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import { type Everyday, EVERYDAY } from '@/domain/person'
import { useApp } from '@/page/app/useApp'
import { activityLevels } from '@/rules/energy/burn/activityLevels'
import { firstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'
import { LevelRow } from './LevelRow'

interface ActivityLevelsProps {
  person: Person | null
  everyday: Everyday | null
  factor: number | null
  onLevel: (everyday: Everyday) => void
  onOwn?: () => void
}

export function ActivityLevels({ person, everyday, factor, onLevel, onOwn }: ActivityLevelsProps): ReactElement {
  const { t, user } = useApp()
  const cfg = energyConfig(user.settings.energyModel)
  const levels = person ? activityLevels(person, cfg) : []
  const own =
    person && factor !== null
      ? { factor, kcal: firstGuess({ ...person, activityFactor: factor }, cfg).kcal }
      : undefined
  return (
    <div className="sect-b" role="radiogroup" aria-label={t('activity.day')}>
      {EVERYDAY.map((name) => (
        <LevelRow
          key={name}
          name={t(`activity.${name}`)}
          level={levels.find((level) => level.everyday === name)}
          isChosen={factor === null && name === everyday}
          onChoose={() => onLevel(name)}
        />
      ))}
      {(onOwn || factor !== null) && (
        <LevelRow name={t('activity.own')} level={own} isChosen={factor !== null} onChoose={() => onOwn?.()} />
      )}
    </div>
  )
}
