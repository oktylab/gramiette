import type { ReactElement, ReactNode } from 'react'
import { useHasPlugin } from '@/page/native/native'
import { NativeScanner } from './NativeScanner'
import type { OnCode } from './readCodes'
import { WebScanner } from './WebScanner'

export interface ScannerProps {
  onDetected: OnCode
  /** codes are not told while something else is open */
  paused: boolean
  /** changes when a code that was told already may be told again */
  rearm?: number
  /** on the picture: what is being looked up */
  children?: ReactNode
}

// The camera, until a barcode is seen. The Android app has a full screen of its own for it.
export function BarcodeScanner(props: ScannerProps): ReactElement {
  return useHasPlugin('BarcodeScanner') ? <NativeScanner {...props} /> : <WebScanner {...props} />
}
