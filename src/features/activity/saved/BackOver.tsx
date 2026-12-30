'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

export function BackOver(): ReactElement {
  const { t } = useApp()
  return (
    <button
      type="button"
      className="iconbtn act-back"
      aria-label={t('common.back')}
      onClick={() => goBack('/activity')}
    >
      <Icon name="chevronLeft" />
    </button>
  )
}
