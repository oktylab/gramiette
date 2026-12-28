'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement, ReactNode } from 'react'
import type { Where } from '@/components/food'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/goBack'
import { AddWhere } from './AddWhere'

interface AddHeadProps {
  at: Where
  onAt: (at: Where) => void
  menu: ReactNode
}

// The meal is the title, and is changed right there.
export function AddHead({ at, onAt, menu }: AddHeadProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  return (
    <header className="hdr in fadd-h">
      <button
        type="button"
        className="iconbtn hdr-back"
        data-back="/"
        aria-label={t('food.close')}
        onClick={() => goBack(router, '/')}
      >
        <Icon name="xmark" />
      </button>
      <h1 className="sr-only">{t('food.title')}</h1>
      <AddWhere at={at} onChange={onAt} />
      {menu}
    </header>
  )
}
