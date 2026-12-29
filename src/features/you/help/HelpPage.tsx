import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { APP } from '@/config/app'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'

const PRIVACY = ['where', 'routes', 'account', 'track', 'search', 'photos', 'map'] as const

export function HelpPage(): ReactElement {
  const { t } = useApp()
  return (
    <SettingsPage id="help">
      <Section>
        <Item id="setup">
          <Row title={t('you.help.setup')} chevron href="/welcome?from=settings" />
        </Item>
        <Item>
          <Row title={t('you.licences')} chevron href="/settings/licences" />
        </Item>
        <Item>
          <Row title={t('you.help.version')} value={<span className="num">{APP.version}</span>} />
        </Item>
      </Section>
      <div id="privacy">
        <Section title={t('you.privacy')}>
          {PRIVACY.map((fact) => (
            <Row key={fact} title={t(`you.privacy.${fact}`)} value={t(`you.privacy.${fact}.v`)} />
          ))}
        </Section>
      </div>
    </SettingsPage>
  )
}
