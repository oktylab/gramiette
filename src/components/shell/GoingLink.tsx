import Link from 'next/link'
import type { ReactElement } from 'react'
import { useSeconds } from '@/components/activity'
import { Icon } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'

export function GoingLink({ item }: { item: ActivityLine }): ReactElement {
  const { t } = useApp()
  const seconds = useSeconds(item)
  return (
    <Link href="/activity" replace className="going">
      <Icon name={item.kind} fill />
      <span className="truncate">{item.goingSince ? t(`act.kind.${item.kind}`) : t('act.paused')}</span>
      <b className="num">{clockText(seconds)}</b>
    </Link>
  )
}
