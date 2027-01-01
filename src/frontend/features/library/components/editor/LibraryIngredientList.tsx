import type { ReactElement } from 'react'
import { UiButton, UiPanel, UiSection } from '@/frontend/components/ui'
import type { LibraryDraftLine } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import { LibraryIngredientRow } from './LibraryIngredientRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryIngredientListProps {
  lines: LibraryDraftLine[]
  onPut: (line: LibraryDraftLine) => void
  onOpen: (key: string) => void
  onRemove: (line: LibraryDraftLine) => void
  onAdd: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryIngredientList(props: LibraryIngredientListProps): ReactElement {
  const { lines, onPut, onOpen, onRemove, onAdd } = props
  const { t } = useApp()
  return (
    <UiSection title={t('library.ingredients')} isBare>
      {lines.length > 0 && (
        <UiPanel>
          {lines.map((line) => (
            <LibraryIngredientRow
              key={line.key}
              line={line}
              onChange={onPut}
              onOpen={() => onOpen(line.key)}
              onRemove={() => onRemove(line)}
            />
          ))}
        </UiPanel>
      )}
      <div className="mt-10" data-needs="lines">
        <UiButton icon="plus" onClick={onAdd}>
          {t('library.addIngredient')}
        </UiButton>
      </div>
    </UiSection>
  )
}
