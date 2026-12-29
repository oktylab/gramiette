'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

export function BackOver(): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  return (
    <button
      type="button"
      className="iconbtn act-back"
      aria-label={t('common.back')}
      onClick={() => goBack(router, '/activity')}
    >
      <Icon name="chevronLeft" />
    </button>
  )
}
