import type { ReactElement } from 'react'
import { Row, Section, Waits } from '@/components/ui'
import { WIKI_SLUGS } from '@/components/wiki/slugs.gen'
import { useApp } from '@/page/app/useApp'
import { AppRows } from './AppRows'
import { MyRows } from './MyRows'

// Three cards, told apart by what is in them: the person's own things, how the app behaves, and what there is to read.
export function SettingGroups(): ReactElement {
  const { t } = useApp()
  return (
    <div className="cols even">
      <div className="col you-groups">
        <Waits name="you.rows">
          <MyRows />
        </Waits>
      </div>
      <div className="col you-groups">
        <AppRows />
        <Section>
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
