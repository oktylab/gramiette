import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { usePlaceAllowed } from '@/page/recording/usePlaceAllowed'

// Whether routes can be drawn.
export function PlaceRow(): ReactElement {
  const { t } = useApp()
  const { allowed, change } = usePlaceAllowed()
  return (
    <Item id="place">
      <Row
        title={t('act.place')}
        value={allowed && t(allowed === 'yes' ? 'you.activity.place.on' : 'you.activity.place.off')}
        onClick={change}
      />
    </Item>
  )
}
