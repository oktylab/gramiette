'use client'
import type { ReactElement } from 'react'
import { Info, NumField, Row, Stepper } from '@/components/ui'
import { MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { Draft } from './recipeDraft'

interface RecipeFactsProps {
  draft: Draft
  onChange: (part: Partial<Draft>) => void
}

export function RecipeFacts({ draft, onChange }: RecipeFactsProps): ReactElement {
  const { t } = useApp()
  const cooked = (
    <span className="flex items-center gap-2">
      {t('library.cooked')}
      <Info title={t('library.cooked')}>{t('library.cooked.info')}</Info>
    </span>
  )
  return (
    <div className="col">
      <input
        className="field"
        value={draft.name}
        maxLength={LETTERS.recipeName}
        onChange={(event) => onChange({ name: event.target.value })}
        placeholder={t('library.name')}
        aria-label={t('library.name')}
      />
      <div className="sect-b">
        <Row title={t('library.portionsLabel')}>
          <span className="lib-step">
            <Stepper
              value={draft.servings}
              onChange={(servings) => onChange({ servings })}
              min={0.5}
              max={MOST_RECIPE_SERVINGS}
              ariaLabel={t('library.portionsLabel')}
            />
          </span>
        </Row>
        <Row title={cooked}>
          <NumField
            label={t('library.cooked')}
            value={draft.cookedWeightG}
            onChange={(cookedWeightG) => onChange({ cookedWeightG })}
            unit="g"
            digits={5}
          />
        </Row>
      </div>
    </div>
  )
}
