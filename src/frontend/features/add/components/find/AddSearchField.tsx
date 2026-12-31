import type { ReactElement, Ref } from 'react'
import { UiButton, UiIconButton, UiPageLink, UiSearchField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { type FoodWhere, whereQuery } from '@/frontend/utils/foods/foodEntry'
import { AddSearchFilters } from './AddSearchFilters'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddSearchFieldProps {
  at: FoodWhere
  search: FoodSearch
  isSearching: boolean
  onOpen: () => void
  onClose: () => void
  ref: Ref<HTMLInputElement>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddSearchField({ at, search, isSearching, onOpen, onClose, ref }: AddSearchFieldProps): ReactElement {
  const { t } = useApp()
  const isEmpty = !search.isActive && !isSearching
  const buttons = isEmpty ? (
    <UiIconButton
      as={<UiPageLink href={`/scan?${whereQuery(at)}`} />}
      look="search"
      icon="barcode"
      label={t('food.scan')}
    />
  ) : (
    <div className="flex flex-none items-center gap-10">
      {search.isActive && <AddSearchFilters search={search} />}
      {isSearching && (
        <UiButton as={<button type="button" className="-mx-8" />} look="bare" size="word" onClick={onClose}>
          {t('common.cancel')}
        </UiButton>
      )}
    </div>
  )
  return (
    <UiSearchField
      look={isEmpty ? 'top' : 'topWraps'}
      ref={ref}
      value={search.q}
      onChange={(words) => {
        onOpen()
        search.setQ(words)
      }}
      onOpen={onOpen}
      end={buttons}
    />
  )
}
