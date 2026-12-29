import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function ScanButton({ isScanning, onClick }: { isScanning: boolean; onClick: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <button
      type="button"
      className="iconbtn fsearch-b"
      aria-pressed={isScanning}
      aria-label={t('food.scan')}
      onClick={onClick}
    >
      <Icon name={isScanning ? 'xmark' : 'barcode'} />
    </button>
  )
}
