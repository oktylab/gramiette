'use client'
import type { ReactElement } from 'react'
import { type Where, whereQuery } from '@/components/food/log/entry'
import { PageLink } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface NothingFoundProps {
  at: Where
  words: string
  onQuick: () => void
}

export function NoneFoundActions({ at, words, onQuick }: NothingFoundProps): ReactElement {
  const { t } = useApp()
  const name = words ? `&name=${encodeURIComponent(words)}` : ''
  return (
    <>
      <PageLink className="btn" href={`/contribute?${whereQuery(at)}${name}`}>
        {t('food.create')}
      </PageLink>
      <button type="button" className="btn" onClick={onQuick}>
        {t('food.quickEntry')}
      </button>
    </>
  )
}
