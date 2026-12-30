'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

interface BackOverProps {
  /** what is open over the page is closed first */
  onBack?: (() => void) | undefined
}

export function BackOver({ onBack }: BackOverProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  return (
    <button
      type="button"
      className="iconbtn act-back"
      aria-label={t('common.back')}
      onClick={onBack ?? (() => goBack(router, '/activity'))}
    >
      <Icon name="chevronLeft" />
    </button>
  )
}
