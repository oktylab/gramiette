import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

export function DayShare({ share }: { share: number }): ReactElement {
  const { t, fmt } = useApp()
  return (
    <span className="plate-n num">
      {`${fmt.num(share * 100, 0)} %`}
      <small>{t('today.ofDay')}</small>
    </span>
  )
}
