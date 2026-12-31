import type { ReactElement } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { LETTERS } from '@/shared/config/foods/limits'
import { FoodNamed } from '@/frontend/components/foods/picture/FoodNamed'
import { UiTextField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodDraftChange } from '@/frontend/hooks/foods/sheet/useFoodDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNameFieldsProps extends FoodDraftChange {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNameFields({
  draft: { name, imageUrl, icon, unseen },
  onChange,
}: FoodNameFieldsProps): ReactElement {
  const { t } = useApp()
  return (
    <FoodNamed
      icon={icon}
      usual={foodIcons.of(name, unseen?.category)}
      photo={imageUrl}
      onIcon={(chosen) => onChange({ icon: chosen, imageUrl: null })}
      onPhoto={(address) => onChange({ imageUrl: address })}
    >
      <UiTextField
        name="name"
        enterKeyHint="next"
        label={t('food.name')}
        value={name}
        maxLength={LETTERS.foodName}
        onChange={(text) => onChange({ name: text })}
      />
    </FoodNamed>
  )
}
