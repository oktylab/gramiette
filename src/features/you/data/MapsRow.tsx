import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { pageHref } from '@/features/you/addresses'
import { useApp } from '@/page/app/useApp'
import { megabytes } from '@/page/map/offline/megabytes'
import { sizeOf } from '@/page/map/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'

// The maps on the phone, and how large all of them are.
export function MapsRow(): ReactElement {
  const { t, fmt } = useApp()
  const size = useOfflineMaps().maps.reduce((sum, map) => sum + sizeOf(map), 0)
  return (
    <Section>
      <Item id="maps">
        <Row
          title={t('you.maps')}
          value={t('you.maps.size', { n: megabytes(fmt, size) })}
          chevron
          href={pageHref('maps')}
        />
      </Item>
    </Section>
  )
}
