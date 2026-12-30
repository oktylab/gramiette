import type { ReactElement } from 'react'
import { Icon, RowText } from '@/components/ui'
import type { ActivityLevel } from '@/rules/energy/burn/activityLevels'
import { LevelFacts } from './LevelFacts'

interface LevelRowProps {
  name: string
  level: Omit<ActivityLevel, 'everyday'> | undefined
  isChosen: boolean
  onChoose: () => void
}

export function LevelRow({ name, level, isChosen, onChoose }: LevelRowProps): ReactElement {
  return (
    <button type="button" role="radio" aria-checked={isChosen} className="lrow tap" onClick={onChoose}>
      <RowText title={name} subtitle={level && <LevelFacts {...level} />} />
      <Icon name="check" className={isChosen ? 'text-[1.25rem]' : 'invisible text-[1.25rem]'} />
    </button>
  )
}
