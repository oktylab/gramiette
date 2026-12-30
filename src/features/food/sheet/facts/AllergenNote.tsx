'use client'
import type { ReactElement } from 'react'
import { avoidedIn, type SheetFood } from '@/components/food'
import { Icon } from '@/components/ui'
import { foods } from '@/contracts/foods'
// eslint-disable-next-line no-restricted-imports -- a food that is gone is no error here, but one that states nothing
import { useIsComing } from '@/page/api/cache/useIsComing'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { allergenNames } from './allergenNames'
import { WORDS } from './AllergenNote.const'

// Only what this person avoids. The copy in an entry has no allergens, so its food is asked.
export function AllergenNote({ food }: { food: SheetFood }): ReactElement | null {
  const { t, user } = useApp()
  const avoided = user.settings.allergens
  const id = food.scores || !avoided.length ? null : food.foodId
  const sent = id ? { params: { id } } : null
  // that a food is gone, or states nothing, is said as well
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
