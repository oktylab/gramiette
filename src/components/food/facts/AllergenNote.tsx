'use client'
import type { ReactElement } from 'react'
import { avoidedIn } from '@/components/food/item/avoided'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { Icon } from '@/components/ui'
import { foods } from '@/contracts/foods'
// eslint-disable-next-line no-restricted-imports -- a food that is gone is no error here, but one that states nothing
import { useIsComing } from '@/page/api/cache/useIsComing'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { allergenNames } from './foodFacts'

const WORDS = {
  contains: 'food.contains',
  mayContain: 'food.mayContainThis',
  other: 'food.mayContainOther',
} as const

export function AllergenNote({ food }: { food: SheetFood }): ReactElement | null {
  const { t, user } = useApp()
  const avoided = user.settings.allergens
  const id = food.scores || !avoided.length ? null : food.foodId
  const sent = id ? { params: { id } } : null
  const asked = useLater(foods.get, sent)
  if (useIsComing(foods.get, sent)) return null
  const found = avoidedIn(food.scores ?? asked?.food.scores ?? {}, avoided)
  if (!found) return null
  if (found.kind === 'notStated') return <p className="small muted mt-3">{t('allergen.notStated')}</p>
  return (
    <p className="fhead-a" role="alert">
      <Icon name="warning" />
      <span>{t(WORDS[found.kind], { list: allergenNames(found.ids, t) })}</span>
    </p>
  )
}
