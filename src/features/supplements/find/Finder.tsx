'use client'
import { type ReactElement, useState } from 'react'
import { BarcodeScanner, SearchField } from '@/components/food'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { FoundSupplements } from './FoundSupplements'
import { UnknownCode } from './UnknownCode'
import { useScannedCode } from './useScannedCode'
import { useSettled } from './useSettled'
import { useUsLabels } from './useUsLabels'

interface FinderProps {
  onPick: (supplementId: string) => void
}

// By name in the app's list, by its barcode, in the US label database, or copied from its label.
export function Finder({ onPick }: FinderProps): ReactElement {
  const { t } = useApp()
  const [typed, setTyped] = useState('')
  const words = useSettled(typed)
  const usLabels = useUsLabels(words, onPick)
  const scan = useScannedCode(onPick)
  const scanButton = (
    <button
      type="button"
      className="iconbtn fsearch-b"
      aria-pressed={scan.isScanning}
      aria-label={t('supplements.scan')}
      onClick={scan.toggle}
    >
      <Icon name={scan.isScanning ? 'xmark' : 'barcode'} />
    </button>
  )
  return (
    <>
      <SearchField
        value={typed}
        onChange={(text) => {
          setTyped(text)
          scan.forget()
        }}
        placeholder={t('supplements.search')}
        autoFocus
        end={scanButton}
      />
      <div className="grid gap-[var(--gap)]">
        {scan.isScanning && <BarcodeScanner onDetected={(code) => void scan.look(code)} paused={false} />}
        {scan.unknown ? (
          <UnknownCode code={scan.unknown} />
        ) : (
          <FoundSupplements words={words} usLabels={usLabels} onPick={onPick} />
        )}
      </div>
    </>
  )
}
