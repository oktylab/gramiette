import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { type Everyday, EVERYDAY } from '@/shared/enums/person'
import { UiEmojiPicture, UiPanel } from '@/frontend/components/ui'
import { BODY_DAY_PICTURES } from '@/frontend/config/body'
import { useUiEmojiChoice } from '@/frontend/hooks/ui/useUiEmojiChoice'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityLevels } from '@/frontend/features/you/utils/youActivityLevels'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import type { Person } from '@/shared/calculations/energy/person'
import { YouLevelRow } from './YouLevelRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouActivityLevelsProps {
  person: Person | null
  everyday: Everyday | null
  factor: number | null
  onLevel: (everyday: Everyday) => void
  onOwn: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouActivityLevels({ person, everyday, factor, onLevel, onOwn }: YouActivityLevelsProps): ReactElement {
  const { t, user } = useApp()
  const { placeOf, move } = useUiEmojiChoice()
  const cfg = energyConfig(user.settings.energyModel)
  const levels = person ? activityLevels(person, cfg) : []
  const own =
    person && factor !== null
      ? { factor, kcal: firstGuess({ ...person, activityFactor: factor }, cfg).kcal }
      : undefined
  return (
    <div className="grid gap-12" role="radiogroup" aria-label={t('activity.day')}>
      <UiPanel>
        {EVERYDAY.map((name) => (
          <YouLevelRow
            key={name}
            picture={<UiEmojiPicture name={BODY_DAY_PICTURES[name]} look="choice" place={placeOf(name)} />}
            name={t(`activity.${name}`)}
            level={levels.find((level) => level.everyday === name)}
            isChosen={factor === null && name === everyday}
            onPick={() => {
              onLevel(name)
              move(name)
            }}
          />
        ))}
      </UiPanel>
      <UiPanel>
        <YouLevelRow name={t('activity.own')} level={own} isChosen={factor !== null} onPick={onOwn} />
      </UiPanel>
    </div>
  )
}
