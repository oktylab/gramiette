import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { StoredValue } from '@/page/storage/StoredValue'
import { stubLocalStorage } from '../../stubs/localStorage'

const KEYS = ['app-a', 'app-day:1', 'app-day:2', 'app-value']

function keepsNothing(): never {
  throw new DOMException('Access is denied', 'SecurityError')
}

function refusingStorage(): void {
  vi.stubGlobal('localStorage', { getItem: keepsNothing, setItem: keepsNothing, removeItem: keepsNothing })
}

afterEach(() => {
  phoneStorage.remove(...KEYS)
  vi.unstubAllGlobals()
})

describe('phoneStorage', () => {
  it('writes the plain text that phones already hold', () => {
    const kept = stubLocalStorage()
    phoneStorage.set('app-a', 'meals')
    expect(kept.get('app-a')).toBe('meals')
    expect(phoneStorage.get('app-a')).toBe('meals')
    expect(phoneStorage.get('app-day:1')).toBeNull()
  })

  it('takes away everything that starts alike, and nothing else', () => {
    const kept = stubLocalStorage()
    phoneStorage.set('app-a', 'x')
    phoneStorage.set('app-day:1', 'x')
    phoneStorage.set('app-day:2', 'x')
    phoneStorage.removeAll('app-day:')
    expect([...kept.keys()]).toEqual(['app-a'])
  })

  it('remembers until the app closes when the phone refuses to store', () => {
    refusingStorage()
    expect(phoneStorage.get('app-a')).toBeNull()
    phoneStorage.set('app-a', 'meals')
    phoneStorage.set('app-day:1', 'x')
    expect(phoneStorage.get('app-a')).toBe('meals')
    phoneStorage.removeAll('app-day:')
    expect(phoneStorage.get('app-day:1')).toBeNull()
    expect(phoneStorage.get('app-a')).toBe('meals')
  })

  it('tells who listens, until they stop', () => {
    stubLocalStorage()
    const listener = vi.fn()
    const stop = phoneStorage.subscribe(listener)
    phoneStorage.set('app-a', '1')
    phoneStorage.remove('app-a')
    stop()
    phoneStorage.set('app-a', '2')
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('StoredValue', () => {
  const Backup = z.object({ keep: z.number().min(1).default(7), folder: z.string().nullable().default(null) })
  const backup = (): StoredValue<z.infer<typeof Backup>> => new StoredValue('app-value', Backup)

  beforeEach(() => void stubLocalStorage())

  it('starts with what the schema fills in', () => {
    expect(backup().get()).toEqual({ keep: 7, folder: null })
  })

  it('changes one part and keeps the others, also for the next start of the app', () => {
    const before = backup()
    before.change({ folder: 'Download' })
    before.change({ keep: 3 })
    expect(before.get()).toEqual({ keep: 3, folder: 'Download' })
    expect(backup().get()).toEqual({ keep: 3, folder: 'Download' })
    expect(phoneStorage.get('app-value')).toBe('{"keep":3,"folder":"Download"}')
  })

  it('starts over when what is stored cannot be read', () => {
    phoneStorage.set('app-value', '{"keep":3')
    expect(backup().get()).toEqual({ keep: 7, folder: null })
    phoneStorage.set('app-value', '{"keep":0}')
    expect(backup().get()).toEqual({ keep: 7, folder: null })
  })

  it('gives the same object as long as nothing changed, which React needs', () => {
    const kept = backup()
    kept.change({ keep: 3 })
    expect(kept.get()).toBe(kept.get())
  })
})
