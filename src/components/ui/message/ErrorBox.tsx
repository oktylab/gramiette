'use client'
import type { ReactElement } from 'react'
import type { T } from '@/i18n'
import type { ApiError } from '@/page/api/ApiError'
import { errorText } from '@/page/format/errorText'
import { Icon } from '@/components/ui/icon/Icon'

interface ErrorBoxProps {
  error: ApiError
  onRetry: () => void
  t: T
  /** older data is still on screen, so an engine that is restarting needs no box */
  stale?: boolean
}

export function ErrorBox({ error, onRetry, t, stale = false }: ErrorBoxProps): ReactElement | null {
  const isAway = error.unreachable
  if (isAway && stale) return null
  const [look, icon] = isAway ? ['banner', 'cloudSlash'] : ['banner bad', 'warning']
  return (
    <div role="alert" className={look}>
      <Icon name={icon} />
      <div className="min-w-0 flex-1">
        <p>{errorText(error, t)}</p>
        <button type="button" className="btn plain xs" style={{ paddingInline: 0 }} onClick={onRetry}>
          {t('common.retry')}
        </button>
      </div>
    </div>
  )
}
