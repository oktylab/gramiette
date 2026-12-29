'use client'
import type { ReactElement } from 'react'
import { Fold, Info, NumField, Row, Switch } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { Draft } from './recipeDraft'

interface RecipeMoreProps {
  draft: Draft
  onChange: (part: Partial<Draft>) => void
}

// What most recipes do without. It stands open when something of it is filled in.
export function RecipeMore({ draft, onChange }: RecipeMoreProps): ReactElement {
  const { t } = useApp()
  const { split, cookedWeightG, notes } = draft
  const titled = (title: string, about: string): ReactElement => (
    <span className="flex items-center gap-2">
      {title}
      <Info title={title}>{about}</Info>
    </span>
  )
  return (
    <Fold title={t('common.more')} open={split || !!cookedWeightG || !!notes}>
      <Row title={titled(t('library.split'), t('library.split.info'))}>
        <Switch checked={split} onChange={(isOn) => onChange({ split: isOn })} label={t('library.split')} />
      </Row>
      <Row title={titled(t('library.cooked'), t('library.cooked.info'))}>
        <NumField
          label={t('library.cooked')}
          value={cookedWeightG}
          onChange={(grams) => onChange({ cookedWeightG: grams })}
          unit="g"
          digits={5}
        />
      </Row>
      <div className="p-[var(--gap)]">
        <textarea
          className="field"
          rows={3}
          maxLength={LETTERS.recipeNotes}
          value={notes}
          onChange={(event) => onChange({ notes: event.target.value })}
          placeholder={t('library.notes')}
          aria-label={t('library.notes')}
        />
      </div>
    </Fold>
  )
}
