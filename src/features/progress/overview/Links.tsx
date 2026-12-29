'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { NutrientsValue } from './NutrientsValue'
import { WaistValue } from './WaistValue'

// Each with the one fact worth knowing before opening it.
export function Links(): ReactElement {
  const { t } = useApp()
  return (
    <div className="sect-b">
      <Row href="/nutrients" title={t('progress.link.nutrients')} value={<NutrientsValue />} chevron />
      <Row href="/body" title={t('progress.link.body')} value={<WaistValue />} chevron />
      <Row href="/progress/drinks" title={t('progress.drinks')} chevron />
    </div>
  )
}
