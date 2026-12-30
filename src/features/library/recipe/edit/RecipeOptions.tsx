'use client'
import type { ReactElement } from 'react'
import { NoteField, Row, Switch, WriteTable } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { Draft } from './recipeDraft'
import { TitleWithInfo } from './TitleWithInfo'

interface RecipeOptionsProps {
  draft: Draft
  onChange: (part: Partial<Draft>) => void
}

// What most recipes do without.
export function RecipeOptions({ draft: { split, notes }, onChange }: RecipeOptionsProps): ReactElement {
  const { t } = useApp()
  return (
    <WriteTable>
      <Row title={<TitleWithInfo title={t('library.split')} about={t('library.split.info')} />}>
        <Switch checked={split} onChange={(isOn) => onChange({ split: isOn })} label={t('library.split')} />
      </Row>
      <NoteField
        label={t('library.notes')}
        maxLength={LETTERS.recipeNotes}
        value={notes}
        onChange={(text) => onChange({ notes: text })}
      />
    </WriteTable>
  )
}
