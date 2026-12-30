'use client'
import type { ReactElement } from 'react'
import { Icon, Later } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { LeftLine } from './LeftLine'
import type { View } from './useView'
import { VIEWS } from './useView.const'
import { ICONS } from './ListHead.const'

interface ListHeadProps {
  view: View
  onView: (view: View) => void
  date: string
}

// The names of the two lists above the list, and what the day still has room for.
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
