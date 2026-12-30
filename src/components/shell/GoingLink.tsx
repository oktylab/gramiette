'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { LOOKS } from '@/components/activity/motion/MotionMark.const'
import { MotionMark } from '@/components/activity/motion/MotionMark'
import { useMotion } from '@/components/activity/motion/useMotion'
import { Icon } from '@/components/ui'
import type { GoingActivity } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'

// One tap back to the activity that goes on. It says what the app sees somebody do, in the words and the picture of its
// screen.
export function GoingLink({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const { motion } = useMotion(item)
  return (
    <Link href="/activity" replace className="going">
      <MotionMark motion={motion} />
      <span className="truncate">{t(LOOKS[motion].name)}</span>
      <Icon name="chevronRight" />
    </Link>
  )
}
