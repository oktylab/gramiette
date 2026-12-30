'use client'
import type { ReactElement } from 'react'
import { LOOKS } from '@/components/activity/motion/looks'
import { MotionMark } from '@/components/activity/motion/MotionMark'
import { useMotion } from '@/components/activity/motion/useMotion'
import { Icon, PageLink } from '@/components/ui'
import type { GoingActivity } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'

export function GoingLink({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const { motion } = useMotion(item)
  return (
    <PageLink href="/activity" replace className="going">
      <MotionMark motion={motion} />
      <span className="truncate">{t(LOOKS[motion].name)}</span>
      <Icon name="chevronRight" />
    </PageLink>
  )
}
