import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ApiError } from '@/frontend/services/api/ApiError'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { LibraryRecipeEditor } from '@/frontend/features/library/components/editor/LibraryRecipeEditor'
import { draftOfCopy, recipeDraftOf } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { LibraryRecipeView } from './LibraryRecipeView'
import { isRecipe } from '@/shared/calculations/foods/recipeSums'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeLoadedProps {
  id: string
  use: 'view' | 'edit' | 'copy'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeLoaded({ id, use }: LibraryRecipeLoadedProps): ReactElement {
  const { t } = useApp()
  const { item } = useSuspenseQuery(foodQueries.get(id)).data
  if (!isRecipe(item)) throw new ApiError(404, 'not_found', 'recipe not found')
  if (use === 'edit') return <LibraryRecipeEditor id={id} start={recipeDraftOf(item)} />
  if (use === 'copy') return <LibraryRecipeEditor start={draftOfCopy(item, t)} />
  return <LibraryRecipeView key={item.updatedAt} food={item} onGone={() => goBack('/library')} />
}
