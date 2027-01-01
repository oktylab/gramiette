import { type ReactElement, useState } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { FOOD_ICONS, type FoodIcon } from '@/shared/enums/foodIcons'
import { UiSearchField, UiSheet, UiSheetFoot, UiButton } from '@/frontend/components/ui'
import { FOOD_ICON_GROUPS } from '@/frontend/config/foods/food'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiEmojiChoice } from '@/frontend/hooks/ui/useUiEmojiChoice'
import { FoodIconGrid } from './FoodIconGrid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPictureSheetProps {
  value: FoodIcon | null
  photo?: { take: () => void; pick: () => void } | undefined
  onPick: (icon: FoodIcon) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPictureSheet({ value, photo, onPick, onClose }: FoodPictureSheetProps): ReactElement {
  const { t } = useApp()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState(value)
  const { placeOf, move } = useUiEmojiChoice()
  const found = query.trim() ? foodIcons.named(query) : null
  const groups = FOOD_ICON_GROUPS.map(([id, first], at) => {
    const next = FOOD_ICON_GROUPS[at + 1]?.[1]
    const end = next && FOOD_ICONS.indexOf(next)
    return { id, icons: FOOD_ICONS.slice(FOOD_ICONS.indexOf(first), end) }
  })
  function choose(icon: FoodIcon): void {
    setChosen(icon)
    move(icon)
  }
  function use(): void {
    if (chosen) onPick(chosen)
  }
  const shown = { value: chosen, placeOf, onPick: choose }
  return (
    <UiSheet isOpen onClose={onClose} title={t('food.picture')} size="full">
      <div className="sticky top-[calc(41px+max(40px,1.875rem))] z-4 -mx-bleed grid gap-10 bg-sheet px-bleed pb-8">
        {photo && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-10">
            <UiButton size="pair" icon="camera" onClick={photo.take}>
              {t('food.photo.take')}
            </UiButton>
            <UiButton size="pair" icon="image" onClick={photo.pick}>
              {t('food.photo.choose')}
            </UiButton>
          </div>
        )}
        <UiSearchField look="sheet" value={query} onChange={setQuery} placeholder={t('food.picture.search')} />
      </div>
      {found ? (
        <>
          <FoodIconGrid icons={found} label={t('food.picture')} {...shown} />
          {!found.length && (
            <p className="py-24 text-center text-label-2">{t('food.noResults', { q: query.trim() })}</p>
          )}
        </>
      ) : (
        groups.map(({ id, icons }) => (
          <section key={id}>
            <h3 className="mt-14 mb-4 text-15 font-500 text-label-2">{t(`food.picture.${id}`)}</h3>
            <FoodIconGrid icons={icons} label={t(`food.picture.${id}`)} {...shown} />
          </section>
        ))
      )}
      <UiSheetFoot label={t('food.picture.use')} isOff={!chosen || chosen === value} onGo={use} />
    </UiSheet>
  )
}
