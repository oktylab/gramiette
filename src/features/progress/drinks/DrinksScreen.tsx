'use client'
import type { ReactElement } from 'react'
import { Header, Skeleton } from '@/components/ui'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { DrinkCards } from './DrinkCards'

export function DrinksScreen(): ReactElement {
  const { t } = useApp()
  const range = useRange()
  return (
    <>
      <Header
        title={t('progress.drinks')}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<RangePicker range={range} />}
      />
      {range ? <DrinkCards days={range.finished} /> : <Skeleton height={320} />}
    </>
  )
}
