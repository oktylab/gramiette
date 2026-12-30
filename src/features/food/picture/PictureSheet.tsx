'use client'
import { type ReactElement, useState } from 'react'
import { Icon, SearchField, Sheet } from '@/components/ui'
import type { FoodIcon } from '@/domain/foodIcons'
import { useApp } from '@/page/app/useApp'
import { iconsNamed } from '@/rules/foods/iconsNamed'
import { ICON_GROUPS } from './iconGroups'
import { IconGrid } from './IconGrid'

interface PictureSheetProps {
  /** the drawing it has now; null when it has a photo */
  value: FoodIcon | null
  photo?: { take: () => void; pick: () => void } | undefined
  onChoose: (icon: FoodIcon) => void
  onClose: () => void
}

// Every drawing by its kind, found by a word in either language. One tap takes it.
export function PictureSheet({ value, photo, onChoose, onClose }: PictureSheetProps): ReactElement {
  const { t } = useApp()
  const [query, setQuery] = useState('')
  const found = query.trim() ? iconsNamed(query) : null
  return (
    <Sheet open onClose={onClose} title={t('food.picture')} full>
      <div className="pics-top">
        {photo && (
          <div className="pics-photo">
            <button type="button" className="btn" onClick={photo.take}>
              <Icon name="camera" />
              {t('food.photo.take')}
            </button>
            <button type="button" className="btn" onClick={photo.pick}>
              <Icon name="image" />
              {t('food.photo.choose')}
            </button>
          </div>
        )}
        <SearchField still value={query} onChange={setQuery} placeholder={t('food.picture.search')} />
      </div>
      {found ? (
        <>
          <IconGrid icons={found} value={value} label={t('food.picture')} onChoose={onChoose} />
          {!found.length && <p className="pics-none">{t('food.noResults', { q: query.trim() })}</p>}
        </>
      ) : (
        ICON_GROUPS.map(({ id, icons }) => (
          <section key={id}>
            <h4 className="pics-h">{t(`food.picture.${id}`)}</h4>
            <IconGrid icons={icons} value={value} label={t(`food.picture.${id}`)} onChoose={onChoose} />
          </section>
        ))
      )}
    </Sheet>
  )
}
