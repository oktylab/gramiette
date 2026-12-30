import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

// Who does not want to see calories still sees how far the day is.
export function DayShare({ share }: { share: number }): ReactElement {
  const { t, fmt } = useApp()
  return (
    <span className="plate-n num">
      {`${fmt.num(share * 100, 0)} %`}
      <small>{t('today.ofDay')}</small>
    </span>
  )
}
