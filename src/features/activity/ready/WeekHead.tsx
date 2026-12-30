import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { CardHead } from '@/features/activity/card/CardHead'
import { useApp } from '@/page/app/useApp'

interface WeekHeadProps {
  isOpen: boolean
  /** left out while there is nothing to open */
  onOpen: ((isOpen: boolean) => void) | undefined
}

// It opens every way that was gone.
export function WeekHead({ isOpen, onOpen }: WeekHeadProps): ReactElement {
  const { t } = useApp()
  if (!onOpen) return <CardHead title={<h1>{t('act.thisWeek')}</h1>} />
  return (
    <CardHead
      title={
        <h1>
          <button type="button" className="act-open" aria-expanded={isOpen} onClick={() => onOpen(!isOpen)}>
            {t('act.thisWeek')}
            <Icon name="chevronDown" />
          </button>
        </h1>
      }
    />
  )
}
