'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { recentSearches } from '@/contracts/recentSearches'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { MOST } from './LastSearches.const'

// What is behind the empty search field.
export function LastSearches({ onSearch }: { onSearch: (words: string) => void }): ReactElement | null {
  const { t } = useApp()
  const searches = useAnswer(recentSearches.list, {}).data?.items ?? []
  if (!searches.length) return null
  return (
    <div className="sect-b" aria-label={t('food.lastSearches')}>
      {searches.slice(0, MOST).map((words) => (
        <Row
          key={words}
          icon="history"
          title={<span className="clamp">{words}</span>}
          onClick={() => onSearch(words)}
        />
      ))}
    </div>
  )
}
