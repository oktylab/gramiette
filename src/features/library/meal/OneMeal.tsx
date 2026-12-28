'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Empty, Header } from '@/components/ui'
import { savedMeals } from '@/contracts/savedMeals'
import { Loaded } from '@/features/library/recipe/Loaded'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/goBack'
import { MealView } from './MealView'

export function OneMeal({ id }: { id: string }): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const answer = useAnswer(savedMeals.list, {})
  return (
    <Loaded answer={answer}>
      {({ items }) => {
        const meal = items.find((item) => item.id === id)
        if (meal) return <MealView meal={meal} onGone={() => goBack(router, '/library')} />
        return (
          <>
            <Header title={t('library.meal')} back={{ label: t('common.back'), to: '/library' }} />
            <Empty icon="bookmark" title={t('library.gone')} />
          </>
        )
      }}
    </Loaded>
  )
}
