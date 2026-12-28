import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { photoNative } from '@/page/native/nativePhoto'
import { stubPhone, type StubbedPhone } from '../../stubs/phone'

const LABELS = { light: 'Lampe', turn: "Changer d'appareil photo", shutter: 'Prendre une photo' }
let phone: StubbedPhone

beforeEach(() => {
  phone = stubPhone('BarcodeScanner')
})
afterEach(() => {
  vi.unstubAllGlobals()
})

it('takes the photo of the app as a file, with the names of the buttons', async () => {
  // ff d8 ff: how every JPEG begins
  phone.answers(() => ({ data: '/9j/' }))
  const photo = await photoNative(LABELS)
  expect(phone.calls).toEqual([{ plugin: 'BarcodeScanner', method: 'photo', options: { labels: LABELS } }])
  expect(photo.type).toBe('image/jpeg')
  expect([...new Uint8Array(await photo.arrayBuffer())]).toEqual([0xff, 0xd8, 0xff])
})
