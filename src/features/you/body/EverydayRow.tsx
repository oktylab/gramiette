import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import type { Person } from '@/rules/energy/burn'
import { ActivitySheet } from './ActivitySheet'

// The chosen day. What each comes to stands in its sheet.
export function EverydayRow({ person }: { person: Person | null }): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [isOpen, setIsOpen] = useState(false)
  const { everyday, activityFactor } = user
  const name = everyday && t(`activity.${everyday}`)
  return (
    <Item id="everyday">
      <Row
        title={t('activity.day')}
        value={activityFactor === null ? (name ?? t('you.none')) : t('activity.own')}
        chevron
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <ActivitySheet
          person={person}
          onDone={(chosen) => {
            setIsOpen(false)
            if (chosen.everyday !== everyday || chosen.activityFactor !== activityFactor) void save(chosen)
          }}
        />
      )}
    </Item>
  )
}
