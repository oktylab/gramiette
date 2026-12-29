'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { GhostChart } from '@/components/charts'
import { Card } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Before the first weigh-in.
export function FirstWeightCard(): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  return (
    <Card title={t('progress.weight')}>
      <p className="muted">{t('progress.weight.empty')}</p>
      <GhostChart kind="line" />
      <button type="button" className="btn primary mt-5" onClick={() => setOpen(true)}>
        {t('progress.weigh')}
      </button>
      {isOpen && <WeighSheet lastKg={null} onClose={() => setOpen(false)} />}
    </Card>
  )
}
