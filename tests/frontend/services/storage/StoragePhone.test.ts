import { afterEach, describe, expect, it, vi } from 'vitest'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'
import { stubLocalStorage } from '../../../plugins/stubs/localStorage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('phoneStorage', () => {
  afterEach(() => storagePhone.remove('app-a', 'app-day:1', 'app-day:2'))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes the plain text that phones already hold', () => {
    const kept = stubLocalStorage()
    storagePhone.set('app-a', 'meals')
    expect(kept.get('app-a')).toBe('meals')
    expect(storagePhone.get('app-a')).toBe('meals')
    expect(storagePhone.get('app-day:1')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes away everything that starts alike, and nothing else', () => {
    const kept = stubLocalStorage()
    storagePhone.set('app-a', 'x')
    storagePhone.set('app-day:1', 'x')
    storagePhone.set('app-day:2', 'x')
    storagePhone.removeAll('app-day:')
    expect([...kept.keys()]).toEqual(['app-a'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('remembers until the app closes when the phone refuses to store', () => {
    const refuses = vi.fn().mockThrow(new DOMException('Access is denied', 'SecurityError'))
    vi.stubGlobal('localStorage', { getItem: refuses, setItem: refuses, removeItem: refuses })
    expect(storagePhone.get('app-a')).toBeNull()
    storagePhone.set('app-a', 'meals')
    storagePhone.set('app-day:1', 'x')
    expect(storagePhone.get('app-a')).toBe('meals')
    storagePhone.removeAll('app-day:')
    expect(storagePhone.get('app-day:1')).toBeNull()
    expect(storagePhone.get('app-a')).toBe('meals')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells who listens, until they stop', () => {
    stubLocalStorage()
    const heard: (string | null)[] = []
    const stop = storagePhone.subscribe(() => heard.push(storagePhone.get('app-a')))
    storagePhone.set('app-a', '1')
    storagePhone.remove('app-a')
    stop()
    storagePhone.set('app-a', '2')
    expect(heard).toEqual(['1', null])
  })
})
