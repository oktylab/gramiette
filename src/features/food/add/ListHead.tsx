'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { LeftLine } from './LeftLine'
import { type View, VIEWS } from './useView'

const ICONS = { recent: 'history', favourites: 'star' }

interface ListHeadProps {
  view: View
  onView: (view: View) => void
  date: string
  hasFavourites: boolean
}

// The names of the lists above the list, and what the day still has room for.
export function ListHead({ view, onView, date, hasFavourites }: ListHeadProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fadd-v">
      {hasFavourites ? (
        <div className="fadd-tabs" role="radiogroup" aria-label={t('food.view')}>
          {VIEWS.map((value) => (
            <button key={value} type="button" role="radio" aria-checked={value === view} onClick={() => onView(value)}>
              <Icon name={ICONS[value]} fill={value === view} />
              {t(`food.${value}`)}
            </button>
          ))}
        </div>
      ) : (
        <h2>
          <Icon name={ICONS.recent} />
          {t('food.recent')}
        </h2>
      )}
      <LeftLine date={date} />
    </div>
  )
}
