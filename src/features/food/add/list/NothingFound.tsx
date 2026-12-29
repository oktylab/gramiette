'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { whereQuery } from '@/features/food/whereQuery'
import { useApp } from '@/page/app/useApp'

interface NothingFoundProps {
  at: Where
  /** what was searched for */
  words: string
  onQuick: () => void
}

// The ways out: write the food down, or only its numbers.
export function NothingFound({ at, words, onQuick }: NothingFoundProps): ReactElement {
  const { t } = useApp()
  const name = words ? `&name=${encodeURIComponent(words)}` : ''
  return (
    <>
      <Link className="btn" href={`/contribute?${whereQuery(at)}${name}`}>
        {t('food.create')}
      </Link>
      <button type="button" className="btn" onClick={onQuick}>
        {t('food.quickEntry')}
      </button>
    </>
  )
}
