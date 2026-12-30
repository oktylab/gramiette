import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Going } from './useGoing'

interface LiveFootProps {
  going: Going
  /** somebody moved, so there is something to keep */
  hasWay: boolean
}

// Always at the same place and of the same size. Paused, the way on is where Pause was, and the end beside it is quiet: it
// says what it does, and of nothing gone there is nothing to finish.
export function LiveFoot({ going, hasWay }: LiveFootProps): ReactElement {
  const { t } = useApp()
  const { isPaused, isFinishing, pause, resume, finish, discard } = going
  if (!isPaused)
    return (
      <button type="button" className="act-main" onClick={pause}>
        {t('act.pause')}
      </button>
    )
  return (
    <div className="act-duo">
      <button type="button" className="act-main soft" disabled={isFinishing} onClick={hasWay ? finish : discard}>
        {t(hasWay ? 'act.finish' : 'act.discard')}
      </button>
      <button type="button" className="act-main" disabled={isFinishing} onClick={resume}>
        {t('act.resume')}
      </button>
    </div>
  )
}
