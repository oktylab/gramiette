import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ReplayScale } from './ReplayScale'
import type { Replay } from './useReplay'

interface ReplayBarProps {
  replay: Replay
  onClose: () => void
}

// On the card while a way goes again: where in it we are, how fast it goes, and the way out.
export function ReplayBar({ replay, onClose }: ReplayBarProps): ReactElement {
  const { t } = useApp()
  const { playing, second, speed } = replay
  return (
    <div className="act-line replay num">
      <ReplayScale way={replay} playing={playing} second={second} />
      <button
        type="button"
        className="iconbtn"
        aria-label={`${t('act.replay.speed')} ${speed}×`}
        onClick={playing.faster}
      >
        {speed}×
      </button>
      <button type="button" className="iconbtn" aria-label={t('common.close')} onClick={onClose}>
        <Icon name="xmark" />
      </button>
    </div>
  )
}
