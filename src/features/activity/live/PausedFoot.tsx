import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { LiveFootProps } from './LiveFoot'

// The end is quiet and beside the way on.
export function PausedFoot({ going, begun }: Pick<LiveFootProps, 'going' | 'begun'>): ReactElement {
  const { t } = useApp()
  const { isFinishing, resume, finish } = going
  return (
    <div className="act-duo">
      <button type="button" className="act-main soft" disabled={isFinishing} onClick={() => finish(begun?.())}>
        {t('act.finish')}
      </button>
      <button type="button" className="act-main" disabled={isFinishing} onClick={resume}>
        {t('act.resume')}
      </button>
    </div>
  )
}
