import { describe, expect, it } from 'vitest'
import { photoNative } from '@/page/native/nativePhoto'
import { stubPhone } from '../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('photoNative', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the photo of the app as a file, with the names of the buttons', async () => {
    const labels = { light: 'Lampe', turn: "Changer d'appareil photo", shutter: 'Prendre une photo' }
    const phone = stubPhone('BarcodeScanner')
    // ff d8 ff: how every JPEG begins
    phone.answers(() => ({ data: '/9j/' }))
    const photo = await photoNative(labels)
    expect(phone.calls).toEqual([{ plugin: 'BarcodeScanner', method: 'photo', options: { labels } }])
    expect(photo.type).toBe('image/jpeg')
    expect([...new Uint8Array(await photo.arrayBuffer())]).toEqual([0xff, 0xd8, 0xff])
  })
})
