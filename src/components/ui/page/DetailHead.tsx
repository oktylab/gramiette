'use client'
import type { ReactElement, ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { Header } from './Header'
import { Menu } from '@/components/ui/menu/Menu'
import type { MenuItem } from '@/components/ui/menu/MenuEntry'

interface DetailHeadProps {
  title: string
  sub?: ReactNode
  menu: MenuItem[] | undefined
  back: string
  /** it stands beside the list it was chosen from, not on a page of its own */
  pane?: boolean
}

export function DetailHead({ title, sub, menu, back, pane }: DetailHeadProps): ReactElement {
  const { t } = useApp()
  const more = menu && <Menu items={menu} label={t('common.more')} className="iconbtn bare" />
  if (!pane)
    return (
      <Header
        title={<span className="clamp">{title}</span>}
        sub={sub}
        back={{ label: t('common.back'), to: back }}
        right={more}
      />
    )
  return (
    <div className="lib-pane-h">
      <div className="min-w-0">
        <h2 className="clamp">{title}</h2>
        {sub && <div className="small muted">{sub}</div>}
      </div>
      {more}
    </div>
  )
}
