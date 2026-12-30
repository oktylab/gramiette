import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import type { ApiError } from '@/page/api/ApiError'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'

interface FailedProps {
  error: ApiError
  onRetry: () => void
}

export function Failed({ error, onRetry }: FailedProps): ReactElement {
  const { t } = useApp()
  const [look, icon] = error.unreachable ? ['banner', 'cloudSlash'] : ['banner bad', 'warning']
  return (
    <div role="alert" className={look}>
      <Icon name={icon} />
      <p>{errorText(error, t)}</p>
      <button type="button" className="btn sm" onClick={onRetry}>
        {t('common.retry')}
      </button>
    </div>
  )
}
