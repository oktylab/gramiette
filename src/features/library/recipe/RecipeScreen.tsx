'use client'
import type { ReactElement } from 'react'
import { Waits } from '@/components/ui'
import { NewRecipe } from './edit/NewRecipe'
import { OneRecipe } from './view/OneRecipe'
import { usePath } from '@/page/address/usePath'
import { useQuery } from '@/page/address/useQuery'

// One exported page serves every id, so the id is read from the address.
export function RecipeScreen(): ReactElement {
  const id = usePath().split('/').findLast(Boolean) ?? 'new'
  const isEdited = !!useQuery().get('edit')
  if (id === 'new') return <NewRecipe />
  return (
    <Waits key={isEdited ? 'edit' : 'view'} name={isEdited ? 'recipe.edit' : 'recipe'}>
      <OneRecipe key={id} id={id} isEdited={isEdited} />
    </Waits>
  )
}
