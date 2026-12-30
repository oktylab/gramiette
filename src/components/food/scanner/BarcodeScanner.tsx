import type { ReactElement, ReactNode } from 'react'
import { useHasPlugin } from '@/page/native/useHasPlugin'
import { NativeScanner } from './NativeScanner'
import type { OnCode } from './readCodes'
import { WebScanner } from './WebScanner'

export interface ScannerProps {
  onDetected: OnCode
  paused: boolean
  rearm?: number
  onClose?: () => void
  onType?: () => void
  isPart?: boolean
  children?: ReactNode
}

export function BarcodeScanner(props: ScannerProps): ReactElement {
  return useHasPlugin('BarcodeScanner') ? <NativeScanner {...props} /> : <WebScanner {...props} />
}
