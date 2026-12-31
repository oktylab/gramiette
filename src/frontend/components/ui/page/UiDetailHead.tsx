import type { ReactElement, ReactNode } from 'react'
import { UiMenu } from '@/frontend/components/ui/menu/UiMenu'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'
import { UiHeader } from './UiHeader'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiDetailHeadProps {
  title: string
  sub?: ReactNode
  menu: UiMenuItem[] | undefined
  back: string
  isPane?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiDetailHead({ title, sub, menu, back, isPane }: UiDetailHeadProps): ReactElement {
  const { t } = useApp()
  const more = menu && <UiMenu items={menu} label={t('common.more')} />
  if (!isPane) {
    return (
      <UiHeader
        title={<span className="line-clamp-2">{title}</span>}
        sub={sub}
        back={{ label: t('common.back'), to: back }}
        right={more}
      />
    )
  }
  return (
    <div className="mb-14 flex items-start justify-between gap-12">
      <div className="min-w-0">
        <h2 className="line-clamp-2 text-24/1.15 font-600 tracking-30">{title}</h2>
        {sub && <div className="text-14/1.42 text-label-2">{sub}</div>}
      </div>
      {more}
    </div>
  )
}
