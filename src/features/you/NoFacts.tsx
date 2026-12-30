import type { ReactElement } from 'react'
import { Empty, PageLink } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Without age, height and weight there is nothing to work out from.
export function NoFacts(): ReactElement {
  const { t } = useApp()
  return (
    <Empty
      icon="target"
      title={t('you.goal.facts')}
      action={
        <PageLink href="/welcome?from=settings" className="btn primary">
          {t('you.goal.setup')}
        </PageLink>
      }
    />
  )
}
