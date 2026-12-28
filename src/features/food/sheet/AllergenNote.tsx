'use client'
import type { ReactElement } from 'react'
import { avoidedIn, type SheetFood } from '@/components/food'
import { Icon } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { allergenNames } from './allergenNames'

const WORDS = {
  contains: 'food.contains',
  mayContain: 'food.mayContainThis',
  other: 'food.mayContainOther',
} as const

// Only what this person avoids. The copy in an entry has no allergens, so its food is asked.
export function AllergenNote({ food }: { food: SheetFood }): ReactElement | null {
  const { t, user } = useApp()
  const avoided = user.settings.allergens
  const id = food.scores || !avoided.length ? null : food.foodId
  const asked = useAnswer(foods.get, id ? { params: { id } } : null)
  if (id && !asked.data && !asked.error) return null
  const found = avoidedIn(food.scores ?? asked.data?.food.scores ?? {}, avoided)
  if (!found) return null
  if (found.kind === 'notStated') return <p className="small muted mt-3">{t('allergen.notStated')}</p>
  return (
    <p className="fhead-a" role="alert">
      <Icon name="warning" />
      <span>{t(WORDS[found.kind], { list: allergenNames(found.ids, t) })}</span>
    </p>
  )
}
