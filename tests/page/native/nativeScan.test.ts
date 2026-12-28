import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fromNativeFormat, scanCancelled, scanNative } from '@/page/native/nativeScan'
import { stubPhone, type StubbedPhone } from '../../stubs/phone'

const LABELS = { light: 'Lumière', turn: 'Changer de caméra' }

describe('scanning with the app', () => {
  let phone: StubbedPhone

  beforeEach(() => {
    phone = stubPhone('BarcodeScanner')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('asks for the codes on food, with the names of the buttons', async () => {
    await scanNative(LABELS)
    expect(phone.calls).toEqual([
      {
        plugin: 'BarcodeScanner',
        method: 'scan',
        options: { formats: ['EAN_13', 'EAN_8', 'UPC_A', 'UPC_E'], labels: LABELS },
      },
    ])
  })

  it('answers the first code with something in it', async () => {
    phone.answers(() => ({
      barcodes: [
        { rawValue: '', format: 'EAN_8' },
        { rawValue: '0049000006346', format: 'UPC_A' },
      ],
    }))
    expect(await scanNative(LABELS)).toEqual({ code: '0049000006346', format: 'upc_a' })
  })

  it('answers nothing when nothing was read', async () => {
    phone.answers(() => ({ barcodes: [] }))
    expect(await scanNative(LABELS)).toBeNull()
  })
})

it.each([
  ['EAN_13', 'ean_13'],
  ['ean_8', 'ean_8'],
  ['UPC_E', 'upc_e'],
  ['CODE_128', 'unknown'],
  [undefined, 'unknown'],
])('the format %s of the plugin is %s here', (format, ours) => {
  expect(fromNativeFormat(format)).toBe(ours)
})

// The messages are the ones of ScanPlugin.java and ScanActivity.java.
it.each([
  [new Error('scan canceled'), true],
  ['Cancelled', true],
  [new Error('camera permission denied'), false],
  [new Error('camera not available'), false],
])('%s: closed by the person %s', (refusal, isClosed) => {
  expect(scanCancelled(refusal)).toBe(isClosed)
})
