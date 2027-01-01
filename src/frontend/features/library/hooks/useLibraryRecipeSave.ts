import { useMutation } from '@tanstack/react-query'
import type { RecipeInput } from '@/shared/schemas/foods/recipes'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ApiError } from '@/frontend/services/api/ApiError'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { noticeQuestions } from '@/frontend/services/notices/NoticeQuestions'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface RecipeSaving {
  isBusy: boolean
  finish: (recipe: RecipeInput, open: number) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useLibraryRecipeSave(id: string | undefined): RecipeSaving {
  const { t } = useApp()
  const { mutate: save, isPending } = useMutation({
    ...foodMutations.saveRecipe(id, { isQuiet: true }),
    onSuccess: () => {
      if (id) navigationLayers.closeLeft(1)
      goBack('/library')
    },
    onError: (error) => {
      const isLoop = error instanceof ApiError && error.code === 'recipe_loop'
      noticeToasts.show(isLoop ? t('library.loop.error') : apiErrorText(error, t), { bad: true })
    },
  })

  async function finish(recipe: RecipeInput, open: number): Promise<void> {
    const question = {
      title: t(open === 1 ? 'library.unsure.one.ask' : 'library.unsure.ask', { n: open }),
      action: t('common.save'),
      cancel: t('common.cancel'),
    }
    if (open && !(await noticeQuestions.ask(question))) return
    save(recipe)
  }

  return { isBusy: isPending, finish }
}
