import { useRouter } from 'next/navigation'
import type { MenuItem } from '@/components/ui'
import { type Recipe, recipes } from '@/contracts/recipes'
import { shareAsText } from '@/features/library/shareAsText'
import { useAmountText } from '@/features/library/useAmountText'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { confirm } from '@/page/app/confirm'
import { useApp } from '@/page/app/useApp'
import { canRestore, inputOf } from './recipeInput'
import { recipeText } from './recipeText'

interface RecipeMenuOptions {
  onGone: (id: string) => void
  canShare?: boolean
}

export function useRecipeMenu({ onGone, canShare = false }: RecipeMenuOptions): (recipe: Recipe) => MenuItem[] {
  const { t, fmt } = useApp()
  const router = useRouter()
  const amountText = useAmountText()
  const change = useChange()

  // It only asks when there is no way back.
  async function remove(recipe: Recipe): Promise<void> {
    const { id } = recipe
    const hasWayBack = canRestore(recipe)
    const question = {
      title: t('library.recipe.delete.ask'),
      action: t('common.delete'),
      cancel: t('common.cancel'),
      danger: true,
    }
    if (!hasWayBack && !(await confirm(question))) return
    const isGone = await change({
      changed: recipes,
      work: () => ask(recipes.remove, { params: { id } }),
      done: t('common.deleted'),
      about: recipe.name,
      icon: 'trash',
      undo: hasWayBack ? ({ usedIn }) => ask(recipes.create, { body: { ...inputOf(recipe), usedIn } }) : undefined,
    })
    if (isGone) onGone(id)
  }

  return (recipe) => [
    { label: t('common.edit'), icon: 'pencil', onClick: () => router.push(`/recipes/${recipe.id}?edit=1`) },
    { label: t('common.duplicate'), icon: 'copy', onClick: () => router.push(`/recipes/new?copy=${recipe.id}`) },
    canShare && {
      label: t('library.share'),
      icon: 'share',
      onClick: () => void shareAsText(recipe.name, recipeText(recipe, t, fmt, amountText), t),
    },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove(recipe) },
  ]
}
