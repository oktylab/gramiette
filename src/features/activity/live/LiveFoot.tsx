import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Going } from './useGoing'

// Always at the same place and of the same size. Paused, the way on is where Pause was, and the end beside it is quiet.
export function LiveFoot({ going }: { going: Going }): ReactElement {
  const { t } = useApp()
  const { isPaused, isFinishing, pause, resume, finish } = going
  if (!isPaused)
    return (
      <button type="button" className="act-main" onClick={pause}>
        {t('act.pause')}
      </button>
    )
  return (
    <div className="act-duo">
      <button type="button" className="act-main soft" disabled={isFinishing} onClick={finish}>
        {t('act.finish')}
      </button>
      <button type="button" className="act-main" disabled={isFinishing} onClick={resume}>
        {t('act.resume')}
      </button>
    </div>
  )
}
