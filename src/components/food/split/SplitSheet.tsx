'use client'
import type { ReactElement } from 'react'
import type { RecipeDto } from '@/components/food/item/item'
import type { Where } from '@/components/food/log/entry'
import { Sheet } from '@/components/ui'
import { SplitForm } from './SplitForm'

interface SplitSheetProps {
  recipe: RecipeDto | null
  at: Where
  onAt?: (at: Where) => void
  onClose: () => void
}

export function SplitSheet({ recipe, onClose, ...rest }: SplitSheetProps): ReactElement {
  return (
    <Sheet open={!!recipe} onClose={onClose} title={recipe?.name}>
      {recipe && <SplitForm key={recipe.id} recipe={recipe} onClose={onClose} {...rest} />}
    </Sheet>
  )
}
