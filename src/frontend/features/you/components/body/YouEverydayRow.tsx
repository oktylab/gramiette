import { type ReactElement, useState } from 'react'
import { UiRow, UiRowBox } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { Person } from '@/shared/calculations/energy/person'
import { YouActivitySheet } from './YouActivitySheet'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouEverydayRowProps {
  person: Person | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouEverydayRow({ person }: YouEverydayRowProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: save } = useProfileChange()
  const [isOpen, setIsOpen] = useState(false)
  const { everyday, activityFactor } = user
  const name = everyday && t(`activity.${everyday}`)
  return (
    <UiRowBox id="everyday">
      <UiRow
        title={t('activity.day')}
        value={activityFactor === null ? (name ?? t('you.none')) : t('activity.own')}
        hasChevron
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <YouActivitySheet
          person={person}
          onDone={(chosen) => {
            setIsOpen(false)
            if (chosen.everyday !== everyday || chosen.activityFactor !== activityFactor) save(chosen)
          }}
        />
      )}
    </UiRowBox>
  )
}
