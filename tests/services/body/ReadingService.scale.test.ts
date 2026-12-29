import { describe, expect } from 'vitest'
import { type ChangedDays, type Reading, readings } from '@/contracts/readings'
import type { Sent } from '@/core/endpoint'
import { it as base } from '../../plugins/it'

/**
 * `reading(at, value)`: one as a scale sends it; `save(body)`: how many days that changed; `weights()`, `fats()`: what
 * the app then has in November
 */
const it = base
  .extend('november', { from: '2026-11-01', to: '2026-11-30' })
  .extend('reading', () => (at: string, value: number) => ({ at, value, app: 'Scale' }))
  .extend(
    'save',
    ({ app }) =>
      (body: Sent<typeof readings.saveFromScale>['body']): Promise<{ changed: ChangedDays }> => {
        return app.ask(readings.saveFromScale, { body })
      },
  )
  .extend('weights', ({ app, november }) => async (): Promise<Reading[]> => {
    return (await app.ask(readings.list, { query: { ...november, kind: 'weight' } })).items
  })
  .extend('fats', ({ app, november }) => async (): Promise<Reading[]> => {
    return (await app.ask(readings.list, { query: { ...november, kind: 'bodyFat' } })).items
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveFromScale', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes readings in once, with the app they are from', async ({ reading, save, weights, fats }) => {
    const body = {
      weight: [reading('2026-11-02T07:00:12', 80.123), reading('2026-11-03T07:00', 80)],
      bodyFat: [reading('2026-11-02T07:00', 18.26)],
    }
    expect(await save(body)).toEqual({ changed: { weight: 2, bodyFat: 1 } })
    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })

    expect(await weights()).toMatchObject([
      { date: '2026-11-02', value: 80.12, source: 'health', sourceApp: 'Scale' },
      { date: '2026-11-03', value: 80, source: 'health', sourceApp: 'Scale' },
    ])
    expect(await fats()).toMatchObject([{ kind: 'bodyFat', value: 18.26, source: 'health', sourceApp: 'Scale' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never replaces what was typed, before or after', async ({ app, reading, save, weights }) => {
    const body = {
      weight: [reading('2026-11-02T07:00', 80), reading('2026-11-03T07:00', 80)],
      bodyFat: [reading('2026-11-02T07:00', 18)],
    }
    await app.ask(readings.save, { body: { date: '2026-11-02', kind: 'weight', value: 79 } })
    await app.ask(readings.save, { body: { date: '2026-11-02', kind: 'bodyFat', value: 20 } })
    expect(await save(body)).toEqual({ changed: { weight: 1, bodyFat: 0 } })

    await app.ask(readings.save, { body: { date: '2026-11-03', kind: 'weight', value: 78 } })
    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })
    expect(await weights()).toMatchObject([
      { value: 79, source: 'typed', sourceApp: null },
      { value: 78, source: 'typed', sourceApp: null },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows a correction made on the scale', async ({ reading, save, weights }) => {
    await save({ weight: [reading('2026-11-02T07:00', 80)] })
    const { changed } = await save({ weight: [reading('2026-11-02T06:50', 79.5)] })

    expect(changed.weight).toBe(1)
    expect(await weights()).toMatchObject([{ value: 79.5 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not bring back what was deleted here', async ({ app, reading, save, weights }) => {
    const body = { weight: [reading('2026-11-02T07:00', 80)] }
    await save(body)
    for (const { id } of await weights()) await app.ask(readings.remove, { params: { id } })

    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })
    expect(await weights()).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the scale again on a day whose reading came back with Undo', async ({
    app,
    reading,
    save,
    weights,
    fats,
  }) => {
    await save({
      weight: [reading('2026-11-02T07:00', 80), reading('2026-11-03T07:00', 81)],
      bodyFat: [reading('2026-11-02T07:00', 18)],
    })
    for (const { id } of await weights()) await app.ask(readings.remove, { params: { id } })
    for (const { id } of await fats()) await app.ask(readings.remove, { params: { id } })

    const from = { source: 'health', sourceApp: 'Scale' } as const
    const weight = await app.ask(readings.save, { body: { date: '2026-11-02', kind: 'weight', value: 80, ...from } })
    const fat = await app.ask(readings.save, { body: { date: '2026-11-02', kind: 'bodyFat', value: 18, ...from } })
    expect(weight.item).toMatchObject(from)
    expect(fat.item).toMatchObject(from)

    // the 3rd was not undone, so it stays away
    const body = {
      weight: [reading('2026-11-02T06:50', 79.5), reading('2026-11-03T07:00', 81)],
      bodyFat: [reading('2026-11-02T06:50', 17)],
    }
    expect(await save(body)).toEqual({ changed: { weight: 1, bodyFat: 1 } })
    expect(await weights()).toMatchObject([{ date: '2026-11-02', value: 79.5 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out what no body weighs, and takes what is just possible', async ({ reading, save, weights }) => {
    const weight = [19.99, 20, 400, 400.01].map((kg, i) => reading(`2026-11-0${i + 1}T07:00`, kg))
    const body = { weight, bodyFat: [reading('2026-11-02T07:00', 0)] }
    expect(await save(body)).toEqual({ changed: { weight: 2, bodyFat: 0 } })
    expect((await weights()).map(({ value }) => value)).toEqual([20, 400])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the first believable one of a morning', async ({ reading, save, weights }) => {
    await save({ weight: [reading('2026-11-02T07:00', 3), reading('2026-11-02T07:05', 80)] })
    expect(await weights()).toMatchObject([{ value: 80 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a month 13', { weight: [{ at: '2026-13-02T07:00', value: 80, app: 'Scale' }] }],
    ['an hour 24', { weight: [{ at: '2026-11-02T24:00', value: 80, app: 'Scale' }] }],
    ['a time in words', { weight: [{ at: 'yesterday', value: 80, app: 'Scale' }] }],
    ['a reading of no app', { weight: [{ at: '2026-11-02T07:00', value: 80 }] }],
    ['steps', { steps: [] }],
  ] as const)('refuses %s', async ([, body], { app }) => {
    expect(await app.refusal(readings.saveFromScale, { body })).toBe('invalid_input')
  })
})
