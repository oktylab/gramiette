import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import type { Look, Part } from '@/page/wait/look'
import { LookMemory } from '@/page/wait/LookMemory'
import { stubLocalStorage } from '../../plugins/stubs/localStorage'
import { network } from '../../plugins/stubs/network'

/** `part`: a card; `shipped`: how it is drawn with samples; `look`: how it was on this phone; `kept`: what the phone stores */
const it = base
  .extend('shipped', (): Part => ({ tag: 'section', className: 'card', style: '', html: '<b></b>' }))
  .extend('part', ({ shipped }): Part => ({ ...shipped, height: 120 }))
  .extend('look', ({ part }): Look => ({ version: '2', on: 'phone', parts: [part] }))
  .extend('kept', () => stubLocalStorage())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('LookMemory', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  beforeEach(() => void vi.useFakeTimers())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows after a restart how a place looked, and that another width makes other heights', ({ kept, look }) => {
    new LookMemory('2').keep('weight', look)
    vi.runAllTimers()
    expect(kept.size).toBe(1)
    const later = new LookMemory('2')
    expect(later.get('weight', 'phone')).toEqual(look.parts)
    expect(later.get('weight', 'tablet')?.map(({ height }) => height)).toEqual([undefined])
    expect(later.get('energy', 'phone')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses the samples for what was never seen, and after an update', ({ kept, look, shipped }) => {
    new LookMemory('2').keep('weight', look)
    vi.runAllTimers()
    expect(kept.size).toBe(1)
    const [same, updated] = [new LookMemory('2'), new LookMemory('3')]
    for (const memory of [same, updated]) memory.ship({ weight: [shipped], energy: [shipped] })
    expect(same.get('energy', 'phone')).toEqual([shipped])
    expect(updated.get('weight', 'phone')).toEqual([shipped])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on without samples when their file is missing or broken', async () => {
    const memory = new LookMemory('2')
    for (const answer of [{ status: 404 }, { body: 'no json' }, { body: { weight: 1 } }]) {
      network({ '/looks/en.json': answer })
      await memory.load('en')
      expect(memory.get('weight', 'phone')).toBeNull()
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['no json', '{"weight":{"on":"phone"}}', '[1]'])('starts over when it holds %s', (broken, { kept, look }) => {
    new LookMemory('2').keep('weight', look)
    vi.runAllTimers()
    for (const key of kept.keys()) kept.set(key, broken)
    expect(new LookMemory('2').get('weight', 'phone')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets the place that was learnt longest ago', ({ look }) => {
    const memory = new LookMemory('2')
    for (let i = 0; i <= 200; i++) memory.keep(`place ${i}`, look)
    expect(memory.get('place 0', 'phone')).toBeNull()
    expect(memory.get('place 1', 'phone')).not.toBeNull()
  })
})
