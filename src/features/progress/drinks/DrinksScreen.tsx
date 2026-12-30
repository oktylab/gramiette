'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useApp } from '@/page/app/useApp'
import { DrinkCards } from './DrinkCards'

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
