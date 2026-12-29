import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Recorder } from '@/page/recording/Recorder'
import type { Run } from '@/page/recording/places'
import { type PhoneCall, stubPhone, type StubbedPhone } from '../../stubs/phone'

const RUN: Run = {
  id: 'one',
  kind: 'walk',
  startedAt: '2026-12-28T17:00:00.000Z',
  seconds: 0,
  notice: {
    title: 'Walk',
    pause: 'Pause',
    resume: 'Resume',
    paused: 'Paused',
    unitM: 1000,
    unit: 'km',
    language: 'en',
    say: '',
    sayFirst: '',
    fast: 0,
    slow: 0,
    sayFast: '',
    saySlow: '',
  },
}

let phone: StubbedPhone
let recorder: Recorder
let allowed: string
let lines: string[]
let goingSince: string | null

// The phone's recorder: it hands over the lines after the ones that are known.
function answer({ method, options }: PhoneCall): unknown {
  if (method === 'allowed') return { allowed }
  if (method === 'start') goingSince = '2026-12-28T17:00:00.000Z'
  if (method === 'pause') goingSince = null
  if (method !== 'read') return {}
  const known = 'known' in options ? Number(options.known) : 0
  return { text: lines.slice(known).join('\n'), clock: { seconds: 5, goingSince }, isOff: false }
}

beforeEach(async () => {
  vi.resetModules()
  allowed = 'yes'
  goingSince = null
  lines = ['0,38.71,-9.13,80,5,,0', '1,38.7101,-9.13,,5,,0']
  phone = stubPhone('Recorder')
  phone.answers(answer)
  recorder = new (await import('@/page/recording/Recorder')).Recorder()
})
afterEach(() => void vi.unstubAllGlobals())

describe('Recorder', () => {
  it('reads each place once, also when two ask at the same time', async () => {
    const [first, second] = await Promise.all([recorder.read('one'), recorder.read('one')])
    expect(first.fixes.t).toEqual([0, 1])
    expect(second.fixes.t).toEqual([0, 1])
    lines.push('2,38.7102,-9.13,81,5,,0')
    expect((await recorder.read('one')).fixes).toMatchObject({ t: [0, 1, 2], h: [80, null, 81] })
  })

  it('leaves out a line that was cut off when the phone died', async () => {
    lines.push('2,38.71')
    expect((await recorder.read('one')).fixes.t).toEqual([0, 1])
  })

  it('starts again with nothing for another activity', async () => {
    await recorder.read('one')
    lines = ['0,40,-8,,5,,0']
    expect(await recorder.read('two')).toMatchObject({ id: 'two', fixes: { lat: [40] } })
  })

  it('does not start without the permission', async () => {
    allowed = 'no'
    await recorder.start(RUN)
    expect(phone.methods()).toEqual(['allowed'])
  })

  it('says that no place will come when it may not ask for one', async () => {
    phone.answers((call) => (call.method === 'read' ? { text: '', isOff: false } : answer(call)))
    expect((await recorder.read('one')).isOff).toBe(false)
    allowed = 'no'
    expect((await recorder.read('one')).isOff).toBe(true)
  })

  // The page read the clock before the start had reached the phone, and went back to paused.
  it('says the clock only after a start that is under way', async () => {
    void recorder.start(RUN)
    expect((await recorder.settled('one')).clock).toEqual({ seconds: 5, goingSince: '2026-12-28T17:00:00.000Z' })
  })

  it('switches one after the other, and goes on after one that fails', async () => {
    phone.answers((call) => {
      if (call.method === 'start') throw new Error('no service')
      return answer(call)
    })
    await Promise.all([recorder.start(RUN), recorder.pause(), recorder.stop()])
    expect(phone.methods()).toEqual(['allowed', 'start', 'pause', 'stop'])
  })
})
