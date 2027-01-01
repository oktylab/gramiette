import { describe, expect, it } from 'vitest'
import { callNative, codeOf, hasPlugin, isNativeApp } from '@/frontend/services/phone/phoneBridge'
import { refuse, stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('native', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a browser has no plugins, and a call says so', async () => {
    expect([isNativeApp(), hasPlugin('Files')]).toEqual([false, false])
    await expect(callNative('Files', 'save')).rejects.toThrow('Files is not available here')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the app answers for the plugins it has, and for no other', async () => {
    const phone = stubPhone('Files', 'Touch')
    phone.answers(({ method }) => ({ did: method }))
    expect([isNativeApp(), hasPlugin('Touch'), hasPlugin('Health')]).toEqual([true, true, false])
    expect(await callNative('Files', 'text', { text: 'Oats' })).toEqual({ did: 'text' })
    expect(await callNative('Touch', 'feel')).toEqual({ did: 'feel' })
    await expect(callNative('Health', 'status')).rejects.toThrow('Health is not available here')
    expect(phone.calls).toEqual([
      { plugin: 'Files', method: 'text', options: { text: 'Oats' } },
      { plugin: 'Touch', method: 'feel', options: {} },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a refusal keeps the code the plugin gave it', async () => {
    stubPhone('Health').answers(() => refuse('permission'))
    expect(codeOf(await callNative('Health', 'readings').catch((error: unknown) => error))).toBe('permission')
    expect([codeOf(new Error('without one')), codeOf('text')]).toEqual([null, null])
  })
})
