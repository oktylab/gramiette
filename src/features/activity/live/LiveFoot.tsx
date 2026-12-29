'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { ActivityDetail } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { PausedFoot } from './PausedFoot'
import type { Going } from './useGoing'

export interface LiveFootProps {
  going: Going
  /** what is tapped most; without one it is Pause */
  main?: { label: string; run: () => void }
  /** what was begun and is not saved yet */
  unsaved?: () => ActivityDetail
}

// Always at the same place and of the same size. Paused, the way on is where Pause was, and the end beside it is quiet.
export function LiveFoot({ going, main, unsaved }: LiveFootProps): ReactElement {
  const { t } = useApp()
  const { isPaused, pause } = going
  if (isPaused) return <PausedFoot going={going} unsaved={unsaved} />
  if (!main)
    return (
      <button type="button" className="act-main" onClick={pause}>
        {t('act.pause')}
      </button>
    )
  return (
    <div className="act-duo small">
      <button type="button" className="act-main soft" aria-label={t('act.pause')} onClick={pause}>
        <Icon name="pause" fill />
      </button>
      <button type="button" className="act-main" onClick={main.run}>
        {main.label}
      </button>
    </div>
  )
}
