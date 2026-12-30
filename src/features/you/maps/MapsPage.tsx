'use client'
import type { ReactElement } from 'react'
import { Empty, Section, PageLink } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { MapRow } from './MapRow'

// Every map on the phone, those that are still on their way included.
export function MapsPage(): ReactElement {
  const { t } = useApp()
  const { maps } = useOfflineMaps()
  return maps.length ? (
    <Section>
      {maps.map((map) => (
        <MapRow key={map.id} map={map} />
      ))}
    </Section>
  ) : (
    <Empty
      icon="layers"
      title={t('you.maps.none')}
      action={
        <PageLink className="btn" href="/activity">
          {t('you.maps.get')}
        </PageLink>
      }
    />
  )
}
