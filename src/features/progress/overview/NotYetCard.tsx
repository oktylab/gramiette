'use client'
import type { ReactElement, ReactNode } from 'react'
import { Card } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface NotYetCardProps {
  title: string
  children: ReactNode
}

// Nothing in the last days says nothing about the months before, so the way there stays.
export function NotYetCard({ title, children }: NotYetCardProps): ReactElement {
  const { t } = useApp()
  return (
    <Card title={title}>
      {children}
      <p className="muted mt-4">{t('progress.notYet')}</p>
    </Card>
  )
}
