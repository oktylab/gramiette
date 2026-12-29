'use client'
import { type ReactElement, useState } from 'react'
import { Chips, NumberField, SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { USUAL, least, most } from './PoolForm.const'

export interface PoolFormProps {
  poolM: number
  onClose: () => void
  onSave: (poolM: number) => void
}

export function PoolForm({ poolM, onClose, onSave }: PoolFormProps): ReactElement {
  const { t } = useApp()
  const [long, setLong] = useState<number | null>(poolM)
  const isRight = long !== null && long >= least && long <= most
  return (
    <div className="grid gap-4">
      <NumberField look="large" label={t('act.pool.long')} value={long} onChange={setLong} unit="m" />
      <Chips
        options={USUAL.map((value) => ({ value, label: `${value} m` }))}
        value={USUAL.find((value) => Number(value) === long) ?? null}
        onChange={(value) => setLong(Number(value))}
        label={t('act.pool.long')}
      />
      <SheetFoot
        label={t('common.save')}
        isOff={!isRight}
        onGo={() => {
          if (isRight) onSave(long)
          onClose()
        }}
      />
    </div>
  )
}
