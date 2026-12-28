import type { ReactNode } from 'react'
import { RecipeScreen } from '@/features/library/recipe/RecipeScreen'

// Recipes are known only on the phone, so one page, "_", stands for all of them: whoever serves the files answers every
// other id with it.
export const generateStaticParams = (): { id: string }[] => [{ id: 'new' }, { id: '_' }]

export default function Page(): ReactNode {
  return <RecipeScreen />
}
