import type { ReactElement } from 'react'
import { UiEmpty, UiSection, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { YouMapRow } from '@/frontend/features/you/components/data/YouMapRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMapsPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMapsPage(_props: YouMapsPageProps): ReactElement {
  const { t } = useApp()
  const { maps } = usePhoneOfflineMaps()
  return maps.length ? (
    <UiSection>
      {maps.map((map) => (
        <YouMapRow key={map.id} map={map} />
      ))}
    </UiSection>
  ) : (
    <UiEmpty
      icon="layers"
      title={t('you.maps.none')}
      action={
        <UiButton size="fit" href="/activity">
          {t('you.maps.get')}
        </UiButton>
      }
    />
  )
}
