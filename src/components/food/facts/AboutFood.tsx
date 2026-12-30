'use client'
import type { ReactElement } from 'react'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { OwnPortion, type OwnPortionProps } from '@/components/food/amount/OwnPortion'
import { Fold, Row, Switch } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { CheckUpdates } from './CheckUpdates'
import { FoodFacts } from './FoodFacts'

interface AboutFoodProps {
  food: SheetFood
  isLogged: boolean
  onFood: (food: SheetFood) => void
  isGuess: boolean
  onGuess: (isGuess: boolean) => void
  portion: Omit<OwnPortionProps, 'foodId'>
}

export function AboutFood({ food, isLogged, onFood, isGuess, onGuess, portion }: AboutFoodProps): ReactElement {
  const { t, user } = useApp()
  const { foodId, source, sourceUrl } = food
  const isOwn = source === 'user' && food.createdBy === user.id
  const isProduct = source === 'off'
  const canCopy = !isOwn && food.basis.basisUnit !== 'serving'
  return (
    <Fold title={t('food.about')}>
      <Row title={t('food.guess')}>
        <Switch checked={isGuess} onChange={onGuess} label={t('food.guess')} />
      </Row>
      <OwnPortion foodId={foodId} {...portion} />
      {foodId && canCopy && <Row title={t('food.copy')} href={`/contribute?copy=${foodId}`} chevron />}
      {foodId && isProduct && !isLogged && <CheckUpdates foodId={foodId} onUpdated={onFood} />}
      {foodId && isProduct && sourceUrl && <Row title={t('food.report')} href={sourceUrl} chevron />}
      <FoodFacts food={food} />
    </Fold>
  )
}
