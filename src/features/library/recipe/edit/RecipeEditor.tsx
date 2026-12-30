'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useMemo, useRef } from 'react'
import { FormFoot, Header } from '@/components/ui'
import { type RecipeInput, recipes } from '@/contracts/recipes'
import { ApiError } from '@/page/api/ApiError'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { confirm } from '@/page/app/confirm'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { type Draft, draftInput, isOpen, missingOf, sumsOf } from './recipeDraft'
import { goToMissing } from './goToMissing'
import { RecipeIngredients } from '@/features/library/recipe/edit/lines/RecipeIngredients'
import { RecipeName } from './RecipeName'
import { RecipeOptions } from './RecipeOptions'
import { RecipeResult } from './RecipeResult'
import { suggestedName } from './suggestedName'
import { useRecipeDraft } from './useRecipeDraft'

interface RecipeEditorProps {
  /** left out for a new one */
  id?: string
  start: Draft
}

export function RecipeEditor({ id, start }: RecipeEditorProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const form = useRef<HTMLDivElement>(null)
  const { saving, save } = useSave()
  const { draft, change, putLine, removeLine } = useRecipeDraft(start)
  // without portions there is still the whole dish
  const sums = useMemo(() => sumsOf({ ...draft, servings: draft.servings || 1 }), [draft])
  const suggested = useMemo(() => suggestedName(draft.lines, t), [draft.lines, t])
  const isEmpty = !draft.lines.length
  const named = draft.name.trim() ? draft : { ...draft, name: suggested }
  const input = draftInput(named)
  const missing = isEmpty ? 'lines' : missingOf(named)
  const open = draft.lines.filter(isOpen).length

  async function store(body: RecipeInput): Promise<void> {
    try {
      await (id ? ask(recipes.change, { params: { id }, body }) : ask(recipes.save, { body }))
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'recipe_loop') throw error
      toast(t('library.loop.error'), { bad: true })
      return
    }
    invalidate(recipes)
    goBack(router, '/library')
  }

  async function finish(body: RecipeInput): Promise<void> {
    const question = {
      title: t(open === 1 ? 'library.unsure.one.ask' : 'library.unsure.ask', { n: open }),
      action: t('common.save'),
      cancel: t('common.cancel'),
    }
    if (open && !(await confirm(question))) return
    await save(() => store(body))
  }

  return (
    <>
      <Header
        title={t(id ? 'library.recipe.edit' : 'library.recipe.new')}
        sub={open > 0 && t('library.toCheck', { n: open })}
        back={{ label: t('common.back'), to: '/library' }}
      />
      <div ref={form} className="cols even">
        <div className="col form-col">
          <RecipeName draft={draft} suggested={suggested} onChange={change} />
          <RecipeIngredients
            recipeId={id}
            lines={draft.lines}
            isNew={!id && isEmpty}
            onPut={putLine}
            onRemove={removeLine}
          />
        </div>
        {!isEmpty && (
          <div className="col form-col">
            <RecipeResult draft={draft} sums={sums} onChange={change} />
            <RecipeOptions draft={draft} onChange={change} />
          </div>
        )}
        <FormFoot>
          <button
            type="button"
            className={missing ? 'btn' : 'btn primary'}
            disabled={saving}
            onClick={() => (input ? void finish(input) : goToMissing(form.current, missing))}
          >
            {t(missing ? `library.missing.${missing}` : 'common.save')}
          </button>
        </FormFoot>
      </div>
    </>
  )
}
