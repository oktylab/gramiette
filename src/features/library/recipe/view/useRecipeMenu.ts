import type { MenuItem } from '@/components/ui'
import { type Recipe, recipes } from '@/contracts/recipes'
import { shareAsText } from '@/features/library/shareAsText'
import { useAmountText } from '@/features/library/useAmountText'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { recipeText } from './recipeText'
import { openPage } from '@/page/address/address'

interface RecipeMenuOptions {
  onGone: () => void
}

export function useRecipeMenu({ onGone }: RecipeMenuOptions): (recipe: Recipe) => MenuItem[] {
  const { t, fmt } = useApp()
  const amountText = useAmountText()
  const change = useChange()

  async function remove(recipe: Recipe): Promise<void> {
    const { id } = recipe
    const isGone = await change({
      changed: recipes,
      work: () => ask(recipes.remove, { params: { id } }),
      done: t('common.deleted'),
      about: recipe.name,
      icon: 'trash',
      undo: ({ undo }) => ask(recipes.restore, { body: undo }),
    })
    if (isGone) onGone()
  }

  return (recipe) => [
    { label: t('common.edit'), icon: 'pencil', onClick: () => openPage(`/recipes/${recipe.id}?edit=1`) },
    { label: t('common.duplicate'), icon: 'copy', onClick: () => openPage(`/recipes/new?copy=${recipe.id}`) },
    {
      label: t('library.share'),
      icon: 'share',
      onClick: () => void shareAsText(recipe.name, recipeText(recipe, t, fmt, amountText), t),
    },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove(recipe) },
  ]
}
