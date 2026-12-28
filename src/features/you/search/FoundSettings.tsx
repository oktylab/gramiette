import type { ReactElement } from 'react'
import { Empty, Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { searchSettings } from './searchSettings'

export function FoundSettings({ query }: { query: string }): ReactElement {
  const { t } = useApp()
  const found = searchSettings(query, t)
  if (!found.length) return <Empty icon="magnifier" title={t('you.search.none')} />
  return (
    <Section>
      {found.map(({ href, key, page }) => (
        <Row key={href} title={t(key)} subtitle={page && t(page)} chevron href={href} />
      ))}
    </Section>
  )
}
