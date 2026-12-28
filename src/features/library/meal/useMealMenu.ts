import { useRouter } from 'next/navigation'
import type { MenuItem } from '@/components/ui'
import { type ListedMeal, savedMeals } from '@/contracts/savedMeals'
import { shareAsText } from '@/features/library/shareAsText'
import { useAmountText } from '@/features/library/useAmountText'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { mealText } from './mealText'

interface MealMenuOptions {
  onGone: (id: string) => void
  canShare?: boolean
}

export function useMealMenu({ onGone, canShare = false }: MealMenuOptions): (meal: ListedMeal) => MenuItem[] {
  const { t, fmt } = useApp()
  const router = useRouter()
  const amountText = useAmountText()
  const change = useChange()

  async function remove({ id, name }: ListedMeal): Promise<void> {
    const isGone = await change({
      changed: savedMeals,
      work: () => ask(savedMeals.remove, { params: { id } }),
      done: t('common.deleted'),
      about: name,
      icon: 'trash',
      undo: ({ undo }) => ask(savedMeals.restore, { body: undo }),
    })
    if (isGone) onGone(id)
  }

  return (meal) => [
    { label: t('library.toRecipe'), icon: 'bowl', onClick: () => router.push(`/recipes/new?group=${meal.id}`) },
    canShare && {
      label: t('library.share'),
      icon: 'share',
      onClick: () => void shareAsText(meal.name, mealText(meal, t, fmt, amountText), t),
    },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove(meal) },
  ]
}
