'use client'
import type { ReactElement } from 'react'
import { TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { PictureTile } from '@/features/food/picture/PictureTile'
import { useApp } from '@/page/app/useApp'
import { foodIcon } from '@/rules/foods/foodIcon'
import type { DraftProps } from '@/features/food/contribute/useFoodDraft'

export function NameFields({ draft: { name, imageUrl, icon, unseen }, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fnamed">
      <PictureTile
        icon={icon}
        usual={foodIcon(name, unseen?.category)}
        photo={imageUrl}
        onIcon={(chosen) => onChange({ icon: chosen, imageUrl: null })}
        onPhoto={(address) => onChange({ imageUrl: address })}
      />
      <TextField
        name="name"
        enterKeyHint="next"
        label={t('food.name')}
        value={name}
        maxLength={LETTERS.foodName}
        onChange={(text) => onChange({ name: text })}
      />
    </div>
  )
}
