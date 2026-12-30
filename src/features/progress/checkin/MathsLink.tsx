'use client'
import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function MathsLink(): ReactElement {
  const { t } = useApp()
  return (
    <Section>
      <Row title={t('progress.maths')} chevron href="/settings/how" />
    </Section>
  )
}
