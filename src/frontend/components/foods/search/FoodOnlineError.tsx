import type { ReactElement } from 'react'
import { UiRow, UiButton, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodOnlineErrorProps {
  online: FoodSearch['online']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodOnlineError({ online: { error, retry } }: FoodOnlineErrorProps): ReactElement | null {
  const { t, user } = useApp()
  if (!error) return null
  return (
    <UiPanel>
      <UiRow look="notice" icon="cloudSlash" title={apiErrorText(error, t, user.locale)}>
        <UiButton size="small" onClick={retry}>
          {t('common.retry')}
        </UiButton>
      </UiRow>
    </UiPanel>
  )
}
