'use client'
import type { ReactElement } from 'react'
import { TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { PhotoTile } from '@/features/food/photo/PhotoTile'
import { useApp } from '@/page/app/useApp'
import type { DraftProps } from './useFoodDraft'

export function NameFields({ draft: { name, imageUrl }, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="card fnamed">
      <PhotoTile value={imageUrl} onChange={(address) => onChange({ imageUrl: address })} />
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
