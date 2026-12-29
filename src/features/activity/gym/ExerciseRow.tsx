import type { ReactElement } from 'react'
import { IconButton, RowText } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface ExerciseRowProps {
  name: string
  about: string | null
  isChosen: boolean
  onChoose: () => void
  /** takes its last set off */
  onUndo?: (() => void) | undefined
}

export function ExerciseRow({ name, about, isChosen, onChoose, onUndo }: ExerciseRowProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="act-line">
      <button type="button" className="act-row" aria-pressed={isChosen} onClick={onChoose}>
        <RowText title={isChosen ? <b>{name}</b> : name} subtitle={about && <span className="clamp">{about}</span>} />
      </button>
      {onUndo && <IconButton icon="undo" label={t('act.gym.takeBack', { name })} onClick={onUndo} />}
    </div>
  )
}
