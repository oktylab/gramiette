'use client'
import type { ReactElement } from 'react'
import { LETTERS } from '@/config/letters'
import { PhotoTile } from '@/features/food/photo/PhotoTile'
import { useApp } from '@/page/app/useApp'
import type { DraftProps } from './useFoodDraft'

export function NameFields({ draft: { name, imageUrl }, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="card fnamed">
      <PhotoTile value={imageUrl} onChange={(address) => onChange({ imageUrl: address })} />
      <input
        className="field"
        name="name"
        enterKeyHint="next"
        value={name}
        maxLength={LETTERS.foodName}
        onChange={({ target }) => onChange({ name: target.value })}
        placeholder={t('food.name')}
        aria-label={t('food.name')}
      />
    </div>
  )
}
