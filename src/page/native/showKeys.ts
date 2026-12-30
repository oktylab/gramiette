import { callNative, hasPlugin } from './native'

// The keyboard of the phone for the field that was just given the focus. Android opens it by itself only after a tap on
// the page, and not when the page comes back from the camera.
export function showKeys(): void {
  if (hasPlugin('BarcodeScanner')) void callNative('BarcodeScanner', 'showKeys').catch(() => undefined)
}
