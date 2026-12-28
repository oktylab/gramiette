'use client'
import { useSearchParams } from 'next/navigation'
import { type ComponentType, type ReactElement, useState } from 'react'
import { Header, Menu } from '@/components/ui'
import { type ProgressCard, progressLayout } from '@/config/progressLayout'
import { useApp } from '@/page/app/useApp'
import { setQuery } from '@/page/gestures/address'
import { AveragesCard } from './averages/AveragesCard'
import { CheckinCard } from './CheckinCard'
import { EditScreen } from './EditScreen'
import { EnergyCard } from './energy/EnergyCard'
import { type LinkId, Links } from './Links'
import { WeightCard } from './weight/WeightCard'

const MAIN: Partial<Record<ProgressCard, ComponentType>> = {
  checkin: CheckinCard,
  weight: WeightCard,
  energy: EnergyCard,
}
const BESIDE: Partial<Record<ProgressCard, ComponentType>> = { averages: AveragesCard }
const LINK_IDS: readonly LinkId[] = ['nutrients', 'body', 'intake']

export function ProgressScreen(): ReactElement {
  const { t, user } = useApp()
  // The search on You opens it right away.
  const isAsked = useSearchParams().get('edit') !== null
  const [isEditing, setEditing] = useState(false)
  const { shown } = progressLayout(user.settings.stats)
  const links = shown.flatMap((id) => LINK_IDS.find((link) => link === id) ?? [])

  const cards = (column: typeof MAIN): ReactElement[] =>
    shown.flatMap((id) => {
      const Shown = column[id]
      return Shown ? [<Shown key={id} />] : []
    })
  function closeEditor(): void {
    setEditing(false)
    if (isAsked) setQuery({ edit: null })
  }

  const menu = (
    <Menu
      className="iconbtn"
      label={t('progress.menu')}
      items={[{ icon: 'sliders', label: t('progress.edit'), onClick: () => setEditing(true) }]}
    />
  )
  return (
    <>
      <Header title={t('tab.progress')} right={menu} />
      <div className="cols">
        <div className="col">{cards(MAIN)}</div>
        <div className="col">
          {cards(BESIDE)}
          <Links ids={links} />
        </div>
      </div>
      {(isEditing || isAsked) && <EditScreen onClose={closeEditor} />}
    </>
  )
}
