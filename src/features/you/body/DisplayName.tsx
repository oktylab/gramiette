import type { ReactElement } from 'react'
import { TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { TypedRow } from '@/features/you/setting/TypedRow'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

export function DisplayName(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  return (
    <TypedRow
      id="name"
      title={t('you.name')}
      text={user.displayName || null}
      value={user.displayName}
      onSave={(name) => void save({ displayName: name.trim() })}
      field={(name, type) => (
        <TextField autoFocus label={t('you.name')} value={name} maxLength={LETTERS.displayName} onChange={type} />
      )}
    />
  )
}
