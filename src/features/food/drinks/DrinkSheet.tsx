'use client'
import { type ReactElement, useEffect, useState } from 'react'
import { Sheet } from '@/components/ui'
import type { DrinkKind } from '@/config/drinks'
import { whereQuery } from '@/features/food/whereQuery'
import { useApp } from '@/page/app/useApp'
import { openThings } from '@/page/gestures/pages/openThings'
import { DrinkForm } from './DrinkForm'
import { DrinkGrid } from './DrinkGrid'
import { openPage } from '@/page/address/address'

interface DrinkSheetProps {
  open: boolean
  onClose: () => void
  date: string
}

// First which drink, then how much of it.
export function DrinkSheet({ open, onClose, date }: DrinkSheetProps): ReactElement {
  const { t } = useApp()
  const [kind, setKind] = useState<DrinkKind | null>(null)
  const isChosen = open && !!kind
  // Back goes to the drinks before it closes the sheet.
  useEffect(() => (isChosen ? openThings.add(() => setKind(null)) : undefined), [isChosen])

  function close(): void {
    setKind(null)
    onClose()
  }
  function scan(): void {
    close()
    openPage(`/scan?${whereQuery({ date, meal: 'drinks' })}`)
  }
  return (
    <Sheet
      open={open}
      onClose={close}
      title={kind ? t(`drinks.kind.${kind.id}`) : t('food.drink')}
      {...(kind && { onBack: () => setKind(null) })}
    >
      {kind ? (
        <DrinkForm key={kind.id} kind={kind} date={date} onClose={close} />
      ) : (
        <DrinkGrid onPick={setKind} onScan={scan} />
      )}
    </Sheet>
  )
}
