import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import type { ApiError } from '@/frontend/services/api/ApiError'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiButton } from '@/frontend/components/ui/choice/UiButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiFailedProps {
  error: ApiError
  onRetry: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiFailed({ error, onRetry }: UiFailedProps): ReactElement {
  const { t } = useApp()
  return (
    <div
      role="alert"
      className="mb-group flex flex-wrap items-center gap-x-12 gap-y-10 rounded-card bg-soft py-14 ps-18 pe-14 text-15/1.4 [--color-button:var(--color-card-3)]"
    >
      <span className={uiLooks('flex flex-none text-20', !error.unreachable && 'text-danger')}>
        <UiIcon name={error.unreachable ? 'cloudSlash' : 'warning'} />
      </span>
      <p className="flex-[1_1_10rem]">{apiErrorText(error, t)}</p>
      <UiButton size="small" onClick={onRetry}>
        {t('common.retry')}
      </UiButton>
    </div>
  )
}
