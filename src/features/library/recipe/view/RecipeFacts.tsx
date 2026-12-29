'use client'
import type { ReactElement } from 'react'
import { Row, Stepper, TextField } from '@/components/ui'
import { MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { Draft } from '@/features/library/recipe/edit/recipeDraft'

interface RecipeFactsProps {
  draft: Draft
  onChange: (part: Partial<Draft>) => void
}

export function RecipeFacts({ draft, onChange }: RecipeFactsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="col">
      <div data-needs="name">
        <TextField
          label={t('library.name')}
          value={draft.name}
          maxLength={LETTERS.recipeName}
          onChange={(name) => onChange({ name })}
        />
      </div>
      <div className="sect-b">
        <Row title={t('library.portionsLabel')}>
          <span className="lib-step" data-needs="servings">
            <Stepper
              value={draft.servings}
              onChange={(servings) => onChange({ servings })}
              min={0.5}
              max={MOST_RECIPE_SERVINGS}
              ariaLabel={t('library.portionsLabel')}
            />
          </span>
        </Row>
      </div>
    </div>
  )
}
