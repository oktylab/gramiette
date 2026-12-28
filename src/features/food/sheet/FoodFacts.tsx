'use client'
import type { ReactElement } from 'react'
import type { SheetFood } from '@/components/food'
import { Row } from '@/components/ui'
import { CORE_CODES } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { allergenNames } from './allergenNames'
import { sourceName } from './sourceName'

// By its number, 1 to 4: how far a food is processed.
const NOVA = [undefined, 'food.nova.1', 'food.nova.2', 'food.nova.3', 'food.nova.4'] as const

export function FoodFacts({ food }: { food: SheetFood }): ReactElement {
  const { t } = useApp()
  const { basis, license, imageUrl, imageLicense, ingredientsText, scores, sourceUrl } = food
  const { nutriscore, nova = null, allergens = [], traces = [] } = scores ?? {}
  const known = CORE_CODES.filter((code) => basis.nutrients[code] !== undefined).length
  const novaText = NOVA[nova ?? 0]
  return (
    <>
      <Row title={t('food.source')} value={sourceName(food, t)} href={sourceUrl ?? undefined} chevron={!!sourceUrl} />
      {license && <Row title={t('food.licence')} value={license} />}
      {imageUrl && imageLicense && <Row title={t('food.photo')} value={imageLicense} />}
      <Row title={t('food.known')} value={t('food.ofN', { n: known, all: CORE_CODES.length })} />
      {nutriscore && <Row title="Nutri-Score" value={nutriscore.toUpperCase()} />}
      {novaText && <Row title="NOVA" value={`${nova}, ${t(novaText)}`} />}
      {allergens.length > 0 && <Row title={t('food.allergens')} value={allergenNames(allergens, t)} />}
      {traces.length > 0 && <Row title={t('food.mayContain')} value={allergenNames(traces, t)} />}
      {ingredientsText && <Row title={t('food.ingredients')} subtitle={ingredientsText} />}
    </>
  )
}
