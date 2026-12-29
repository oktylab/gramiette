import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

export function DisplayName(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [name, setName] = useState(user.displayName)
  return (
    <Item id="name">
      <Row title={t('you.name')}>
        <input
          className="field !min-h-[44px] !py-2.5 !w-[min(48%,14rem)] !bg-surface-2 text-end"
          value={name}
          maxLength={LETTERS.displayName}
          autoComplete="off"
          aria-label={t('you.name')}
          onChange={({ target }) => setName(target.value)}
          onBlur={() => name.trim() !== user.displayName && void save({ displayName: name.trim() })}
        />
      </Row>
    </Item>
  )
}
