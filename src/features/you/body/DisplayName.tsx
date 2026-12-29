import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

export function DisplayName(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [name, setName] = useState(user.displayName)
  return (
    <Item id="name">
      <Row title={t('you.name')}>
        <TextField
          isInRow
          label={t('you.name')}
          value={name}
          maxLength={LETTERS.displayName}
          onChange={setName}
          onBlur={() => name.trim() !== user.displayName && void save({ displayName: name.trim() })}
        />
      </Row>
    </Item>
  )
}
