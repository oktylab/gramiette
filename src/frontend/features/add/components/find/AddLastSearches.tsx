import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddLastSearchesProps {
  onPick: (words: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddLastSearches({ onPick }: AddLastSearchesProps): ReactElement | null {
  const { t } = useApp()
  const searches = useSuspenseQuery(foodQueries.recentSearches()).data.items
  if (!searches.length) return null
  return (
    <UiPanel as={<div aria-label={t('food.lastSearches')} />}>
      {searches.slice(0, 6).map((words) => (
        <UiRow
          key={words}
          icon="history"
          title={<span className="line-clamp-2">{words}</span>}
          onClick={() => onPick(words)}
        />
      ))}
    </UiPanel>
  )
}
