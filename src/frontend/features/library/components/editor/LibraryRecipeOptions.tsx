import type { ReactElement } from 'react'
import { LETTERS } from '@/shared/config/foods/limits'
import { UiNoteField, UiRow, UiSection, UiSwitch } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { LibraryRecipeDraft } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { LibraryTitleWithInfo } from './LibraryTitleWithInfo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeOptionsProps {
  draft: LibraryRecipeDraft
  onChange: (part: Partial<LibraryRecipeDraft>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeOptions({ draft: { split, notes }, onChange }: LibraryRecipeOptionsProps): ReactElement {
  const { t } = useApp()
  return (
    <UiSection look="table">
      <UiRow title={<LibraryTitleWithInfo title={t('library.split')} about={t('library.split.info')} />}>
        <UiSwitch isOn={split} onChange={(isOn) => onChange({ split: isOn })} label={t('library.split')} />
      </UiRow>
      <UiNoteField
        label={t('library.notes')}
        maxLength={LETTERS.recipeNotes}
        value={notes}
        onChange={(text) => onChange({ notes: text })}
      />
    </UiSection>
  )
}
