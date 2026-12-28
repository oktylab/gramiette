'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function NutrientsEmpty(): ReactElement {
  const { t } = useApp()
  const logFood = (
    <Link className="btn primary" href="/add">
      {t('progress.logFood')}
    </Link>
  )
  return <Empty icon="leaf" title={t('progress.notYet')} action={logFood} />
}
