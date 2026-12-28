'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { Card, Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function FirstWeightCard(): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const button = (
    <button type="button" className="btn primary" onClick={() => setOpen(true)}>
      {t('progress.weigh')}
    </button>
  )
  return (
    <Card>
      <Empty icon="scale" title={t('progress.weight.none')} action={button} />
      {isOpen && <WeighSheet lastKg={null} onClose={() => setOpen(false)} />}
    </Card>
  )
}
