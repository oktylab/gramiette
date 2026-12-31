import type { ReactElement } from 'react'
import { UiRow, UiSection, UiRowBox } from '@/frontend/components/ui'
import { APP } from '@/shared/config/system/app'
import { YouPageRow } from '@/frontend/features/you/components/settings/YouPageRow'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouHelpPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouHelpPage(_props: YouHelpPageProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <UiSection>
        <UiRowBox id="setup">
          <UiRow title={t('you.help.setup')} hasChevron href="/welcome?from=settings" />
        </UiRowBox>
        <UiRowBox>
          <YouPageRow page="licences" />
        </UiRowBox>
        <UiRowBox>
          <UiRow title={t('you.help.version')} value={<span className="tabular-nums">{APP.version}</span>} />
        </UiRowBox>
      </UiSection>
      <div id="privacy">
        <UiSection title={t('you.privacy')}>
          {(['where', 'routes', 'account', 'track', 'search', 'photos', 'map'] as const).map((fact) => (
            <UiRow key={fact} title={t(`you.privacy.${fact}`)} value={t(`you.privacy.${fact}.v`)} />
          ))}
        </UiSection>
      </div>
    </>
  )
}
