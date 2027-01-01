import { describe, expect } from 'vitest'
import { type ChangedDays, type Reading, readings } from '@/shared/schemas/body/readings'
import type { Sent } from '@/shared/core/endpoint'
import { profile } from '@/shared/schemas/profile/profile'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type ScaleReadings = Sent<typeof readings.import>['body']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-11-02')
  .extend('november', { from: '2026-11-01', to: '2026-11-30' })
  .extend('types', ({ app }) => async (body: Sent<typeof readings.add>['body']): Promise<Reading> => {
    return (await app.ask(readings.add, { body })).item
  })
  .extend(
    'kept',
    ({ app, november }) =>
      async (kind?: Reading['kind']): Promise<Reading[]> =>
        (await app.ask(readings.list, { query: { ...november, ...(kind && { kind }) } })).items,
  )
  .extend(
    'weights',
    ({ kept }) =>
      async (): Promise<[string, number][]> =>
        (await kept('weight')).map(({ date, value }) => [date, value]),
  )
  .extend('forgets', ({ app }) => async (items: Reading[]): Promise<void> => {
    for (const { id } of items) await app.ask(readings.remove, { params: { id } })
  })
  .extend('scale', () => (at: string, value: number) => ({ at, value, app: 'Scale' }))
  .extend('takesOver', ({ app }) => (body: ScaleReadings): Promise<ChangedDays> => {
    return app.ask(readings.import, { body })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person measures', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept once a day for each kind, as it was typed last, until it is deleted', async ({
    app,
    date,
    november,
    types,
    kept,
    forgets,
  }) => {
    expect(await kept(), 'nothing measured yet').toEqual([])
    await types({ date, kind: 'weight', value: 82.4, note: 'after a run' })
    const weight = await types({ date, kind: 'weight', value: 82.1, sourceApp: 'Scale' })
    await types({ date, kind: 'waist', value: 82 })
    const waist = await types({ date, kind: 'waist', value: 81.5 })
    const typed = { date, note: null, source: 'typed', sourceApp: null }
    expect(weight, 'typed by hand, whatever app was named').toEqual({
      id: weight.id,
      kind: 'weight',
      value: 82.1,
      ...typed,
    })
    expect(waist).toEqual({ id: waist.id, kind: 'waist', value: 81.5, ...typed })

    const all = await kept()
    expect(all).toHaveLength(2)
    expect(all).toEqual(expect.arrayContaining([weight, waist]))
    expect(await kept('waist'), 'one kind alone').toEqual([waist])

    for (const day of [november.to, november.from, '2026-10-31', '2026-12-01'])
      await types({ date: day, kind: 'weight', value: 80 })
    const listed = (await kept('weight')).map((reading) => reading.date)
    expect(listed, 'both ends included, the oldest first').toEqual([november.from, date, november.to])

    await forgets([weight, waist])
    expect((await kept()).map((reading) => reading.date)).toEqual([november.from, november.to])
    const gone = { 'a deleted weight': weight.id, 'a deleted waist': waist.id, 'no id': 'not-an-id' }
    for (const [what, id] of Object.entries(gone))
      expect.soft(await app.refusal(readings.remove, { params: { id } }), what).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when no body has it, and taken up to the limit', async ({ app, date, types }) => {
    const possible = [
      { kind: 'weight', value: 20 },
      { kind: 'weight', value: 400 },
      { kind: 'neck', value: 0.1 },
      { kind: 'chest', value: 400 },
      { kind: 'bodyFat', value: 75 },
    ] as const
    for (const measured of possible)
      expect.soft(await types({ date, ...measured }), measured.kind).toMatchObject(measured)

    const wrong = {
      '19.9 kg': { kind: 'weight', value: 19.9 },
      '400.1 kg': { kind: 'weight', value: 400.1 },
      'a weight in words': { kind: 'weight', value: 'eighty' },
      'a waist of nothing': { kind: 'waist', value: 0 },
      'a waist of 400.1 cm': { kind: 'waist', value: 400.1 },
      '75.1 % of fat': { kind: 'bodyFat', value: 75.1 },
      'a kind nobody knows': { kind: 'ankle', value: 20 },
      'a source nobody knows': { kind: 'weight', value: 80, source: 'guess' },
      'a note of 201 letters': { kind: 'weight', value: 80, note: 'x'.repeat(201) },
    }
    for (const [what, body] of Object.entries(wrong))
      expect.soft(await app.refusal(readings.add, { body: { date, ...body } }), what).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is listed for two years at most', async ({ app }) => {
    const twoYears = { from: '2024-01-01', to: '2026-01-01' }
    expect(await app.ask(readings.list, { query: twoYears })).toEqual({ items: [] })
    const wrong = {
      'ends before it starts': { from: '2026-11-02', to: '2026-11-01' },
      'a day more': { ...twoYears, to: '2026-01-02' },
      'a day more, of one kind': { ...twoYears, to: '2026-01-02', kind: 'weight' },
      'no end': { from: '2026-11-01' },
    }
    for (const [what, query] of Object.entries(wrong))
      expect.soft(await app.refusal(readings.list, { query }), what).toBe('invalid_range')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a scale sends', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is taken over once, and never over what was typed', async ({ scale, takesOver, types, kept, weights }) => {
    const body = {
      weight: [scale('2026-11-02T07:00:12', 80.123), scale('2026-11-03T07:00', 80)],
      bodyFat: [scale('2026-11-02T07:00', 18.26), scale('2026-11-03T07:00', 19)],
    }
    await types({ date: '2026-11-03', kind: 'bodyFat', value: 20 })
    expect(await takesOver(body), 'the fat of the third was typed').toEqual({ weight: 2, bodyFat: 1 })
    expect(await takesOver(body), 'the second time').toEqual({ weight: 0, bodyFat: 0 })
    const sent = { note: null, source: 'health', sourceApp: 'Scale' }
    expect(await kept('weight')).toMatchObject([
      { date: '2026-11-02', value: 80.12, ...sent },
      { date: '2026-11-03', value: 80, ...sent },
    ])
    expect(await kept('bodyFat')).toMatchObject([
      { value: 18.26, ...sent },
      { value: 20, source: 'typed', sourceApp: null },
    ])

    await types({ date: '2026-11-03', kind: 'weight', value: 78 })
    expect(await takesOver(body), 'typed after it was sent').toEqual({ weight: 0, bodyFat: 0 })
    expect(await weights()).toEqual([
      ['2026-11-02', 80.12],
      ['2026-11-03', 78],
    ])
    expect((await takesOver({ weight: [scale('2026-11-02T06:50', 79.5)] })).weight, 'corrected on the scale').toBe(1)
    expect((await weights())[0]).toEqual(['2026-11-02', 79.5])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not bring back what was deleted, and is followed again after Undo', async ({
    scale,
    takesOver,
    types,
    kept,
    weights,
    forgets,
  }) => {
    const body = {
      weight: [scale('2026-11-02T07:00', 80), scale('2026-11-03T07:00', 81)],
      bodyFat: [scale('2026-11-02T07:00', 18)],
    }
    await takesOver(body)
    await forgets(await kept())
    expect(await takesOver(body)).toEqual({ weight: 0, bodyFat: 0 })
    expect(await kept()).toEqual([])

    const back = { date: '2026-11-02', source: 'health', sourceApp: 'Scale' } as const
    expect(await types({ ...back, kind: 'weight', value: 80 })).toMatchObject(back)
    expect(await types({ ...back, kind: 'bodyFat', value: 18 })).toMatchObject(back)
    const corrected = {
      weight: [scale('2026-11-02T06:50', 79.5), scale('2026-11-03T07:00', 81)],
      bodyFat: [scale('2026-11-02T06:50', 17)],
    }
    expect(await takesOver(corrected)).toEqual({ weight: 1, bodyFat: 1 })
    expect(await weights(), 'the other day stays deleted').toEqual([['2026-11-02', 79.5]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts by the first of the morning, or else of the day, and the night for the day before', async ({
    app,
    scale,
    takesOver,
    weights,
  }) => {
    await takesOver({
      weight: [
        scale('2026-11-02T21:00', 82),
        scale('2026-11-02T07:10', 80),
        scale('2026-11-02T07:05', 80.4),
        scale('2026-11-03T00:40', 83),
        scale('2026-11-03T22:00', 84),
        scale('2026-11-03T18:00', 81),
        scale('2026-11-05T03:59', 79),
        scale('2026-11-05T04:00', 78),
        scale('2026-11-06T07:00', 3),
        scale('2026-11-06T07:05', 77),
      ],
    })
    expect(await weights()).toEqual([
      ['2026-11-02', 80.4],
      ['2026-11-03', 81],
      ['2026-11-04', 79],
      ['2026-11-05', 78],
      ['2026-11-06', 77],
    ])

    await app.ask(profile.change, { body: { settings: { dayStartHour: 6 } } })
    await takesOver({ weight: [scale('2026-11-10T05:30', 76), scale('2026-11-11T06:00', 75)] })
    expect((await weights()).slice(5), 'for who starts the day at 6').toEqual([
      ['2026-11-09', 76],
      ['2026-11-11', 75],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is left out when no body weighs it, and refused when it cannot be read', async ({
    app,
    scale,
    takesOver,
    weights,
  }) => {
    const weight = [19.99, 20, 400, 400.01].map((kg, i) => scale(`2026-11-0${i + 1}T07:00`, kg))
    const body = { weight, bodyFat: [scale('2026-11-02T07:00', 0)] }
    expect(await takesOver(body)).toEqual({ weight: 2, bodyFat: 0 })
    expect((await weights()).map(([, kg]) => kg)).toEqual([20, 400])

    const wrong = {
      'a month 13': { weight: [scale('2026-13-02T07:00', 80)] },
      'an hour 24': { weight: [scale('2026-11-02T24:00', 80)] },
      'a time in words': { weight: [scale('yesterday', 80)] },
      'a reading of no app': { weight: [{ at: '2026-11-02T07:00', value: 80 }] },
      steps: { steps: [] },
    }
    for (const [what, sent] of Object.entries(wrong))
      expect.soft(await app.refusal(readings.import, { body: sent }), what).toBe('invalid_input')
  })
})
