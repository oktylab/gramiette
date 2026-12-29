'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useMemo } from 'react'
import { FormFoot, Header } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { type RecipeInput, recipes } from '@/contracts/recipes'
import { ApiError } from '@/page/api/ApiError'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { confirm } from '@/page/app/confirm'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/goBack'
import { PortionEnergy } from './PortionEnergy'
import { type Draft, draftInput, isOpen, sumsOf } from './recipeDraft'
import { RecipeFacts } from './RecipeFacts'
import { RecipeIngredients } from './RecipeIngredients'
import { useRecipeDraft } from './useRecipeDraft'

interface RecipeEditorProps {
  /** left out for a new one */
  id?: string
  start: Draft
}

export function RecipeEditor({ id, start }: RecipeEditorProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const { saving, save } = useSave()
  const { draft, change, putLine, removeLine } = useRecipeDraft(start)
  const sums = useMemo(() => sumsOf(draft), [draft])
  const input = draftInput(draft)
  const open = draft.lines.filter(isOpen).length

  async function store(body: RecipeInput): Promise<void> {
    try {
      await (id ? ask(recipes.change, { params: { id }, body }) : ask(recipes.create, { body }))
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
      <div className="cols even !gap-[var(--gap-sec)]">
        <RecipeFacts draft={draft} onChange={change} />
        <div className="col !gap-[var(--gap-sec)]">
          <RecipeIngredients recipeId={id} lines={draft.lines} onPut={putLine} onRemove={removeLine} />
          <textarea
            className="field"
            rows={3}
            maxLength={LETTERS.recipeNotes}
            value={draft.notes}
            onChange={(event) => change({ notes: event.target.value })}
            placeholder={t('library.notes')}
            aria-label={t('library.notes')}
          />
        </div>
        <FormFoot>
          <PortionEnergy sums={sums} />
          <button
            type="button"
            className="btn primary"
            disabled={saving || !input}
            onClick={() => input && void finish(input)}
          >
            {t('common.save')}
          </button>
        </FormFoot>
      </div>
    </>
  )
}
