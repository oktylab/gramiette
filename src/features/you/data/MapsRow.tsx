import type { ReactElement } from 'react'
import { Item, Row } from '@/components/ui'
import { pageHref } from '@/features/you/settings/pageList'
import { useApp } from '@/page/app/useApp'
import { sizeOf } from '@/page/atlas/offline/percentOf'
import { useOfflineMaps } from '@/page/atlas/offline/useOfflineMaps'
import { megabytes } from '@/page/format/megabytes'

export function MapsRow(): ReactElement {
  const { t, fmt } = useApp()
  const size = useOfflineMaps().maps.reduce((sum, map) => sum + sizeOf(map), 0)
  return (
    <Item id="maps">
      <Row
        title={t('you.maps')}
        value={t('you.maps.size', { n: megabytes(fmt, size) })}
        chevron
        href={pageHref('maps')}
      />
    </Item>
  )
}
