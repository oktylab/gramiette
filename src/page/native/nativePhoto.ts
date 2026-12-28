import { callNative } from './native'

// A photo from the camera of the Android app, as large as it was taken. Closed without one, it fails as a scan does.
export async function photoNative(labels: { light: string; turn: string; shutter: string }): Promise<Blob> {
  const { data } = await callNative<{ data: string }>('BarcodeScanner', 'photo', { labels })
  const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0))
  return new Blob([bytes], { type: 'image/jpeg' })
}
