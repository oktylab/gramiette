import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import { EVERYDAY, type Everyday } from '@/domain/person'
import { useApp } from '@/page/app/useApp'
import { activityLevels } from '@/rules/energy/activityLevels'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { LevelRow } from './LevelRow'

interface ActivityLevelsProps {
  /** null while a fact the sums need is missing */
  person: Person | null
  everyday: Everyday | null
  /** set by hand, in place of a level */
  factor: number | null
  onLevel: (everyday: Everyday) => void
  /** left out: a factor set by hand is shown and can only be taken back */
  onOwn?: () => void
}

// The normal days to choose from, each with its factor and what it comes to for this person.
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
