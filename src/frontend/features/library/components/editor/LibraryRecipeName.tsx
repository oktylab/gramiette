import type { ReactElement } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { LETTERS } from '@/shared/config/foods/limits'
import { FoodNamed } from '@/frontend/components/foods/picture/FoodNamed'
import { UiTextField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { LibraryRecipeDraft } from '@/frontend/features/library/utils/libraryRecipeDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeNameProps {
  draft: LibraryRecipeDraft
  suggested: string
  onChange: (part: Partial<LibraryRecipeDraft>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeName({
  draft: { name, icon },
  suggested,
  onChange,
}: LibraryRecipeNameProps): ReactElement {
  const { t } = useApp()
  return (
    <FoodNamed
      needs="name"
      icon={icon}
      usual={foodIcons.of(name || suggested)}
      onIcon={(chosen) => onChange({ icon: chosen })}
    >
      <UiTextField
        label={t('library.name')}
        placeholder={suggested || undefined}
        value={name}
        maxLength={LETTERS.recipeName}
        onChange={(text) => onChange({ name: text })}
      />
    </FoodNamed>
  )
}
