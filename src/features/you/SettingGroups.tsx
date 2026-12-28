import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { WIKI_SLUGS } from '@/components/wiki/slugs.gen'
import { useApp } from '@/page/app/useApp'
import { AppSettings } from './AppSettings'
import { PlanSettings } from './PlanSettings'

export function SettingGroups(): ReactElement {
  const { t } = useApp()
  return (
    <div className="cols even">
      <div className="col you-groups">
        <PlanSettings />
      </div>
      <div className="col you-groups">
        <AppSettings />
        <Section title={t('you.learn')}>
          <Row
            icon="book"
            title={t('you.wiki')}
            value={t('you.wiki.pages', { n: WIKI_SLUGS.length })}
            chevron
            href="/wiki"
          />
          <Row icon="help" title={t('you.help')} chevron href="/settings/help" />
        </Section>
      </div>
    </div>
  )
}
