import type { ReactElement } from 'react'
import { RecipeScreen } from '@/features/library/RecipeScreen'

export const generateStaticParams = (): { id: string }[] => [{ id: 'new' }, { id: '_' }]

export default function Page(): ReactElement {
  return <RecipeScreen />
}
