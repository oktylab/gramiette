import type { ReactElement } from 'react'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { goHome } from '@/frontend/services/navigation/navigationGoBack'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { type FoodWhere, whereQuery } from '@/frontend/utils/foods/foodEntry'
import type { AddLookup } from '@/frontend/features/add/hooks/useAddBarcode'
import { FoodCodeText } from '@/frontend/components/foods/scanner/FoodCodeText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddNotFoundProps {
  state: AddLookup
  at: FoodWhere
  onRetry: (code: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddNotFound({ state, at, onRetry }: AddNotFoundProps): ReactElement | null {
  const { t } = useApp()
  if (state.kind === 'idle' || state.kind === 'looking') return null
  if (state.kind === 'unreadable') return <FoodCodeText text={t('food.badCode')} />
  const { code } = state
  const isMissing = state.kind === 'missing' && !state.isOffline
  const why = state.kind === 'failed' ? state.message : t(isMissing ? 'food.notInDatabase' : 'food.noConnection')

  function searchByName(): void {
    foodAdding.open({ ...at, on: '/' })
    goHome(at.date)
  }

  return (
    <section role="status">
      <FoodCodeText text={why} />
      <UiPanel>
        {!isMissing && <UiRow icon="barcode" title={t('common.retry')} onClick={() => onRetry(code)} />}
        <UiRow
          icon="plus"
          title={t('food.create')}
          hasChevron
          onClick={() => openPage(`/contribute?barcode=${code}&${whereQuery(at)}`)}
        />
        <UiRow icon="magnifier" title={t('food.byName')} hasChevron onClick={searchByName} />
      </UiPanel>
    </section>
  )
}
