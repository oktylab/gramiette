import { describe, expect, it as base, vi } from 'vitest'
import { LOG } from '@/shared/config/system/log'
import { log } from '@/shared/core/Log'
import { linesIn, type LogLineSeen } from '../../plugins/logLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('lines', async ({}, { onCleanup }): Promise<() => LogLineSeen[]> => {
  vi.useFakeTimers({ now: new Date('2026-12-31T10:00:00Z') })
  let text = ''
  log.start({ from: 'page', run: 'test', limits: LOG, clock: Date.now, send: (lines) => void (text += lines) })
  onCleanup(() => log.stop())
  return () => linesIn(text)
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the log', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes every line, however many there are of a kind, each as soon as what runs is done', async ({ lines }) => {
    for (let second = 0; second < 600; second += 1) log.note('sensor', 'pressure', { hPa: 1000 + second })
    await Promise.resolve()
    expect(lines().map(({ hPa }) => hPa)).toEqual(Array.from({ length: 600 }, (_, second) => 1000 + second))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps its own time, also when what is told has one of the same name', async ({ lines }) => {
    log.note('touch', 'tap', { at: [10, 20], from: 'finger' })
    await Promise.resolve()
    expect(lines()).toMatchObject([{ at: '2026-12-31T10:00:00.000Z', from: 'page', name: 'tap' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says before something is asked that it is, and after how it went', async ({ lines }) => {
    log.touch()
    await log.cross('engine', 'GET /one', async () => void vi.advanceTimersByTime(40), {
      gave: () => ({ status: 200 }),
    })
    const refused = log.cross('engine', 'GET /two', () => Promise.reject(new Error('no')))
    await expect(refused).rejects.toThrow('no')
    expect(lines()).toMatchObject([
      { name: 'GET /one', now: 'asked', id: 'test.1.1' },
      { name: 'GET /one', now: 'answered', id: 'test.1.1', ms: 40, status: 200 },
      { name: 'GET /two', now: 'asked', id: 'test.1.2' },
      { name: 'GET /two', now: 'failed', id: 'test.1.2', failed: { said: 'no' } },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('breaks nothing when it breaks itself', async () => {
    log.start({
      from: 'page',
      run: 'test',
      limits: LOG,
      clock: Date.now,
      send: () => {
        throw new Error('no room')
      },
    })
    const trap = {
      get broken(): string {
        throw new Error('cannot be read')
      },
    }
    log.note('state', 'trap', { trap })
    const answer = await log.cross('engine', 'GET /one', () => Promise.resolve(7), {
      gave: () => {
        throw new Error('cannot be told')
      },
    })
    log.flush()
    expect(answer).toBe(7)
  })
})
