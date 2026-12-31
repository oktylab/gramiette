import { type ReactElement, useMemo, useRef } from 'react'
import { UiButton, UiColumn, UiColumns, UiFormFoot, UiHeader } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useLibraryRecipeDraft } from '@/frontend/features/library/hooks/useLibraryRecipeDraft'
import { useLibraryRecipeSave } from '@/frontend/features/library/hooks/useLibraryRecipeSave'
import { libraryGoToMissing } from '@/frontend/features/library/services/libraryGoToMissing'
import {
  draftInput,
  isOpen,
  missingOf,
  type LibraryRecipeDraft,
  suggestedName,
  sumsOf,
} from '@/frontend/features/library/utils/libraryRecipeDraft'
import { LibraryRecipeIngredients } from './LibraryRecipeIngredients'
import { LibraryRecipeName } from './LibraryRecipeName'
import { LibraryRecipeOptions } from './LibraryRecipeOptions'
import { LibraryRecipeResult } from './LibraryRecipeResult'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeEditorProps {
  id?: string
  start: LibraryRecipeDraft
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeEditor({ id, start }: LibraryRecipeEditorProps): ReactElement {
  const { t } = useApp()
  const form = useRef<HTMLDivElement>(null)
  const { isBusy, finish } = useLibraryRecipeSave(id)
  const { draft, change, putLine, removeLine } = useLibraryRecipeDraft(start)
  const sums = useMemo(() => sumsOf({ ...draft, servings: draft.servings || 1 }), [draft])
  const suggested = useMemo(() => suggestedName(draft.lines, t), [draft.lines, t])
  const isEmpty = !draft.lines.length
  const named = draft.name.trim() ? draft : { ...draft, name: suggested }
  const input = draftInput(named)
  const missing = isEmpty ? 'lines' : missingOf(named)
  const open = draft.lines.filter(isOpen).length
  return (
    <>
      <UiHeader
        title={t(id ? 'library.recipe.edit' : 'library.recipe.new')}
        sub={open > 0 && t('library.toCheck', { n: open })}
        back={{ label: t('common.back'), to: '/library' }}
      />
      <UiColumns look="form" as={<div ref={form} />}>
        <UiColumn look="form">
          <LibraryRecipeName draft={draft} suggested={suggested} onChange={change} />
          <LibraryRecipeIngredients
            recipeId={id}
            lines={draft.lines}
            isNew={!id && isEmpty}
            onPut={putLine}
            onRemove={removeLine}
          />
        </UiColumn>
        {!isEmpty && (
          <UiColumn look="form">
            <LibraryRecipeResult draft={draft} sums={sums} onChange={change} />
            <LibraryRecipeOptions draft={draft} onChange={change} />
          </UiColumn>
        )}
        <UiFormFoot>
          <UiButton
            look={missing ? 'plain' : 'primary'}
            isOff={isBusy}
            onClick={() => (input ? void finish(input, open) : libraryGoToMissing(form.current, missing))}
          >
            {t(missing ? `library.missing.${missing}` : 'common.save')}
          </UiButton>
        </UiFormFoot>
      </UiColumns>
    </>
  )
}
