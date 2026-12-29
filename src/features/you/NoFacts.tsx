import Link from 'next/link'
import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Without age, height and weight there is nothing to work out from.
export function NoFacts(): ReactElement {
  const { t } = useApp()
  return (
    <Empty
      icon="target"
      title={t('you.goal.facts')}
      action={
        <Link href="/welcome?from=settings" className="btn primary">
          {t('you.goal.setup')}
        </Link>
      }
    />
  )
}
