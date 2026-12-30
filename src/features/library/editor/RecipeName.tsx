'use client'
import type { ReactElement } from 'react'
import { TextField } from '@/components/ui'
import { LETTERS } from '@/config/limits'
import { PictureTile } from '@/components/food/picture/PictureTile'
import { useApp } from '@/page/app/useApp'
import { foodIcon } from '@/rules/foods/foodIcon'
import type { Draft } from './recipeDraft'

interface RecipeNameProps {
  draft: Draft
  suggested: string
  onChange: (part: Pick<Draft, 'name'> | Pick<Draft, 'icon'>) => void
}

export function RecipeName({ draft: { name, icon }, suggested, onChange }: RecipeNameProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fnamed" data-needs="name">
      <PictureTile icon={icon} usual={foodIcon(name || suggested)} onIcon={(chosen) => onChange({ icon: chosen })} />
      <TextField
        label={t('library.name')}
        placeholder={suggested || undefined}
        value={name}
        maxLength={LETTERS.recipeName}
        onChange={(text) => onChange({ name: text })}
      />
    </div>
  )
}
