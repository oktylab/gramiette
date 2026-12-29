'use client'
import { type ReactElement, useState } from 'react'
import { PastDayPill } from '@/components/body/PastDayPill'
import { Sheet, SheetFoot, Stepper } from '@/components/ui'
import { MOST_DOSE_SERVINGS } from '@/config/amounts'
import type { Supplement } from '@/contracts/supplements'
import { doseText } from '@/features/supplements/doseText'
import { useGuide } from '@/features/supplements/guide/useGuide'
import { Warnings } from '@/features/supplements/guide/Warnings'
import { useApp } from '@/page/app/useApp'

interface DoseSheetProps {
  open: boolean
  onClose: () => void
  supplement: Supplement
  /** servings */
  usual: number
  date: string
  onTake: (dose: { servings: number; date: string }) => Promise<boolean>
}

// Another amount or another day than usual.
export function DoseSheet({ open, onClose, supplement, usual, date, onTake }: DoseSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [servings, setServings] = useState<number | null>(usual)
  const [day, setDay] = useState(date)
  const guide = useGuide(supplement.id, day, open ? servings : null)

  async function take(): Promise<void> {
    if (servings && (await onTake({ servings, date: day }))) onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={<span className="clamp">{supplement.name}</span>}
      action={<PastDayPill day={day} label={t('supplements.date')} onChange={setDay} />}
    >
      <Stepper
        value={servings}
        onChange={setServings}
        step={1}
        min={0.5}
        max={MOST_DOSE_SERVINGS}
        ariaLabel={t('supplements.servings')}
      />
      <p className="small muted mt-2 text-center">{servings ? doseText(supplement, servings, t, fmt) : ''}</p>
      <div className="mt-4">
        <Warnings items={guide?.warnings} />
      </div>
      <SheetFoot label={t('supplements.take')} isOff={!servings} onGo={take} />
    </Sheet>
  )
}
