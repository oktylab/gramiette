import { useMutation } from '@tanstack/react-query'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { shareText } from '@/frontend/services/phone/phoneShare'
import { recipeText } from '@/frontend/features/library/utils/libraryRecipeText'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useLibraryRecipeMenu(food: RecipeFood, onGone: () => void): UiMenuItem[] {
  const { t, fmt } = useApp()
  const amountText = useFoodAmountText()
  const { id, name } = food
  const { mutate: restore } = useMutation(foodMutations.restore())
  const { mutate: remove } = useMutation({
    ...foodMutations.remove(),
    onSuccess: () => {
      noticeToasts.show(t('common.deleted'), {
        about: name,
        icon: 'trash',
        action: noticeUndo(t, () => restore(id)),
      })
      navigationLayers.closeLeft(1)
      onGone()
    },
  })

  async function share(): Promise<void> {
    const how = await shareText(name, recipeText(food, { t, fmt, amountText }))
    if (how === 'shared') return
    noticeToasts.show(t(how === 'copied' ? 'library.copied' : 'library.copy.error'), { bad: how === 'failed' })
  }

  if (food.archivedAt) return [{ label: t('library.restore'), icon: 'undo', onClick: () => restore(id) }]
  return [
    { label: t('common.edit'), icon: 'pencil', onClick: () => openPage(`/recipes/${id}?edit=1`) },
    { label: t('common.duplicate'), icon: 'copy', onClick: () => openPage(`/recipes/new?copy=${id}`) },
    { label: t('library.share'), icon: 'share', onClick: () => void share() },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => remove(id) },
  ]
}
