import type { ReactElement } from 'react'
import { UiIcon, UiRowText, UiRowFrame } from '@/frontend/components/ui'
import type { YouActivityLevel } from '@/frontend/features/you/utils/youActivityLevels'
import { useApp } from '@/frontend/hooks/app/useApp'
import { round10 } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouLevelRowProps {
  name: string
  level: Omit<YouActivityLevel, 'everyday'> | undefined
  isChosen: boolean
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouLevelRow({ name, level, isChosen, onPick }: YouLevelRowProps): ReactElement {
  const { fmt } = useApp()
  return (
    <UiRowFrame as={<button type="button" role="radio" aria-checked={isChosen} />} onClick={onPick}>
      <UiRowText
        title={name}
        subtitle={
          level && (
            <span className="flex flex-wrap gap-x-12 tabular-nums">
              <span>{`×\u00a0${fmt.num(level.factor, 2)}`}</span>
              <span>{`~${fmt.energy(round10(level.kcal))}`}</span>
            </span>
          )
        }
      />
      <UiIcon name="check" look={isChosen ? 'chosen' : 'notChosen'} />
    </UiRowFrame>
  )
}
