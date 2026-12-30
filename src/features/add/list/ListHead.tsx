'use client'
import type { ReactElement } from 'react'
import { Icon, Later } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { LeftLine } from './LeftLine'
import { type View, VIEWS } from './views'

const ICONS = { recent: 'history', library: 'books' }

interface ListHeadProps {
  view: View
  onView: (view: View) => void
  date: string
}

export function ListHead({ view, onView, date }: ListHeadProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fadd-v">
      <div className="fadd-tabs" role="radiogroup" aria-label={t('food.view')}>
        {VIEWS.map((value) => (
          <button key={value} type="button" role="radio" aria-checked={value === view} onClick={() => onView(value)}>
            <Icon name={ICONS[value]} fill={value === view} />
            {t(`food.${value}`)}
          </button>
        ))}
      </div>
      <Later>
        <LeftLine date={date} />
      </Later>
    </div>
  )
}
