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
  /** the person closed the camera of the Android app */
  onClose?: () => void
  /** gives that camera a button to type the code instead */
  onType?: () => void
  /** on a page that has more than the camera: `children`, the code, stands beside it */
  isPart?: boolean
  children?: ReactNode
}

// The camera, until a barcode is seen. The Android app has a full screen of its own for it.
export function BarcodeScanner(props: ScannerProps): ReactElement {
  return useHasPlugin('BarcodeScanner') ? <NativeScanner {...props} /> : <WebScanner {...props} />
}
