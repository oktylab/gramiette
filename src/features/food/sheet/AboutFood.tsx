'use client'
import type { ReactElement } from 'react'
import type { SheetFood } from '@/components/food'
import { Fold, Row, Switch } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { CheckUpdates } from './CheckUpdates'
import { FoodFacts } from './FoodFacts'
import { OwnPortion, type OwnPortionProps } from './OwnPortion'

interface AboutFoodProps {
  food: SheetFood
  /** a logged one keeps its own numbers */
  isLogged: boolean
  /** the same food with newer values */
  onFood: (food: SheetFood) => void
  isGuess: boolean
  onGuess: (isGuess: boolean) => void
  portion: Omit<OwnPortionProps, 'foodId'>
}

// Where the numbers come from, and what can be done about them.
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
      {foodId && isOwn && <Row title={t('food.edit')} href={`/contribute?edit=${foodId}`} chevron />}
      {foodId && canCopy && <Row title={t('food.copy')} href={`/contribute?copy=${foodId}`} chevron />}
      {foodId && isProduct && !isLogged && <CheckUpdates foodId={foodId} onUpdated={onFood} />}
      {foodId && isProduct && sourceUrl && <Row title={t('food.report')} href={sourceUrl} chevron />}
      <FoodFacts food={food} />
    </Fold>
  )
}
