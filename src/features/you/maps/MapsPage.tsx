'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { Empty, Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { MapRow } from './MapRow'

// Every map on the phone, those that are still on their way included.
export function MapsPage(): ReactElement {
  const { t } = useApp()
  const { maps } = useOfflineMaps()
  return (
    <SettingsPage id="maps">
      {maps.length ? (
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
            <Link className="btn" href="/activity">
              {t('you.maps.get')}
            </Link>
          }
        />
      )}
    </SettingsPage>
  )
}
