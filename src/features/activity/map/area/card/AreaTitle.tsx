'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Area } from '@/page/map/offline/area'
import { areaNames } from '@/page/map/offline/known/areaNames'
import { useKnown } from './useKnown'

export function AreaTitle({ area }: { area: Area }): ReactElement {
  const { t } = useApp()
  return <span>{useKnown(areaNames, area) || t('act.map')}</span>
}
