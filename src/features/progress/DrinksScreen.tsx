'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { DrinkCards } from '@/features/progress/drinks/DrinkCards'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useApp } from '@/page/app/useApp'

export function DrinksScreen(): ReactElement {
  const { t } = useApp()
  return (
    <>
      <Header
        title={t('progress.drinks')}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<RangePicker />}
      />
      <Waits name="drinks">
        <DrinkCards />
      </Waits>
    </>
  )
}
