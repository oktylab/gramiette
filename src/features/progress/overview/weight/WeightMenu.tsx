'use client'
import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { WeightChoices } from './useWeightChoices'

interface WeightMenuProps {
  choices: WeightChoices
  hasTrend: boolean
  onOpen: (sheet: 'all' | 'table') => void
}

export function WeightMenu({ choices, hasTrend, onOpen }: WeightMenuProps): ReactElement {
  const { t } = useApp()
  const { leadsWithTrend, dots, forecast } = choices
  const ofTheTrend = [
    'line',
    { label: t('progress.lead.trend'), checked: leadsWithTrend.isOn, onClick: leadsWithTrend.toggle },
    { label: t('progress.dots'), checked: dots.isOn, onClick: dots.toggle },
    { label: t('progress.ahead'), checked: forecast.isOn, onClick: forecast.toggle },
  ] as const
  return (
    <Menu
      label={t('progress.weight')}
      items={[
        { icon: 'list', label: t('progress.weighIns'), onClick: () => onOpen('all') },
        { icon: 'grid', label: t('progress.table'), onClick: () => onOpen('table') },
        ...(hasTrend ? ofTheTrend : []),
      ]}
    />
  )
}
