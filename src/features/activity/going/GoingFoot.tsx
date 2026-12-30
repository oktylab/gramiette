import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { GoingWay } from './GoingWay'

interface GoingFootProps {
  going: Pick<GoingWay, 'isPaused' | 'pause' | 'resume'>
  /** what ends it, once it is paused */
  end?: { text: string; onEnd: () => void }
  isBusy?: boolean
}

// Always at the same place and of the same size. Paused, the way on is where Pause was, and the end beside it is quiet.
export function GoingFoot({ going, end, isBusy = false }: GoingFootProps): ReactElement {
  const { t } = useApp()
  const { isPaused, pause, resume } = going
  const main = (
    <button type="button" className="act-main" disabled={isBusy} onClick={isPaused ? resume : pause}>
      {t(isPaused ? 'act.resume' : 'act.pause')}
    </button>
  )
  if (!isPaused || !end) return main
  return (
    <div className="act-duo">
      <button type="button" className="act-main soft" disabled={isBusy} onClick={end.onEnd}>
        {end.text}
      </button>
      {main}
    </div>
  )
}
