'use client'
import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// The whole sum has a page of its own.
export function MathsLink(): ReactElement {
  const { t } = useApp()
  return (
    <Section>
      <Row title={t('progress.maths')} chevron href="/settings/how" />
    </Section>
  )
}
