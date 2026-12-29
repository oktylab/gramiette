'use client'
import type { ReactElement } from 'react'
import type { RecipeDto, Where } from '@/components/food'
import { Sheet } from '@/components/ui'
import { SplitForm } from './SplitForm'

interface SplitSheetProps {
  recipe: RecipeDto | null
  at: Where
  /** given where nothing else on the screen says where it goes */
  onAt?: (at: Where) => void
  onClose: () => void
}

// A recipe that is logged food by food: each can be changed or left out before.
export function SplitSheet({ recipe, onClose, ...rest }: SplitSheetProps): ReactElement {
  return (
    <Sheet open={!!recipe} onClose={onClose} title={recipe?.name}>
      {recipe && <SplitForm key={recipe.id} recipe={recipe} onClose={onClose} {...rest} />}
    </Sheet>
  )
}
