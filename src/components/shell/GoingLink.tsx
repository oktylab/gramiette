import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { GoingActivity } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'

export function GoingLink({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const isPaused = item.goingSince === null
  return (
    <Link href="/activity" replace className="going">
      {isPaused ? <Icon name="pause" fill /> : <i className="going-dot" />}
      <span className="truncate">{t(isPaused ? 'act.live.paused' : 'act.recording')}</span>
      <Icon name="chevronRight" />
    </Link>
  )
}
