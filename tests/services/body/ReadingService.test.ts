import { describe, expect, it } from 'vitest'
import type { z } from 'zod'
import { bodyWeights, type Weight } from '@/contracts/bodyWeights'
import { type ChangedDays, type HealthReadings, healthReadings } from '@/contracts/healthReadings'
import { type Measurement, measurements } from '@/contracts/measurements'
import { openApp } from '../../support/openApp'

const NOVEMBER = { from: '2026-11-01', to: '2026-11-30' }

const reading = (at: string, value: number): { at: string; value: number; app: string } => ({ at, value, app: 'Scale' })

describe('ReadingService', () => {
  const app = openApp()
  const save = (body: z.input<typeof HealthReadings>): Promise<{ changed: ChangedDays }> =>
    app.ask(healthReadings.save, { body })
  const weights = async (): Promise<Weight[]> => (await app.ask(bodyWeights.list, { query: NOVEMBER })).items
  const fats = async (): Promise<Measurement[]> => (await app.ask(measurements.list, { query: NOVEMBER })).items

  it('takes readings in once, with the app they are from', async () => {
    const body = {
      weight: [reading('2026-11-02T07:00:12', 80.123), reading('2026-11-03T07:00', 80)],
      bodyFat: [reading('2026-11-02T07:00', 18.26)],
    }
    expect(await save(body)).toEqual({ changed: { weight: 2, bodyFat: 1 } })
    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })

    expect(await weights()).toMatchObject([
      { date: '2026-11-02', weightKg: 80.12, source: 'health', sourceApp: 'Scale' },
      { date: '2026-11-03', weightKg: 80, source: 'health', sourceApp: 'Scale' },
    ])
    expect(await fats()).toMatchObject([{ kind: 'bodyFat', value: 18.26, source: 'health', sourceApp: 'Scale' }])
  })

  it('never replaces what was typed, before or after', async () => {
    const body = {
      weight: [reading('2026-11-02T07:00', 80), reading('2026-11-03T07:00', 80)],
      bodyFat: [reading('2026-11-02T07:00', 18)],
    }
    await app.ask(bodyWeights.save, { body: { date: '2026-11-02', weightKg: 79 } })
    await app.ask(measurements.save, { body: { date: '2026-11-02', kind: 'bodyFat', value: 20 } })
    expect(await save(body)).toEqual({ changed: { weight: 1, bodyFat: 0 } })

    await app.ask(bodyWeights.save, { body: { date: '2026-11-03', weightKg: 78 } })
    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })
    expect(await weights()).toMatchObject([
      { weightKg: 79, source: 'typed', sourceApp: null },
      { weightKg: 78, source: 'typed', sourceApp: null },
    ])
  })

  it('follows a correction made on the scale', async () => {
    await save({ weight: [reading('2026-11-02T07:00', 80)] })
    const { changed } = await save({ weight: [reading('2026-11-02T06:50', 79.5)] })

    expect(changed.weight).toBe(1)
    expect(await weights()).toMatchObject([{ weightKg: 79.5 }])
  })

  it('does not bring back what was deleted here', async () => {
    const body = { weight: [reading('2026-11-02T07:00', 80)] }
    await save(body)
    for (const { id } of await weights()) await app.ask(bodyWeights.remove, { params: { id } })

    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })
    expect(await weights()).toEqual([])
  })

  it('follows the scale again on a day whose reading came back with Undo', async () => {
    await save({
      weight: [reading('2026-11-02T07:00', 80), reading('2026-11-03T07:00', 81)],
      bodyFat: [reading('2026-11-02T07:00', 18)],
    })
    for (const { id } of await weights()) await app.ask(bodyWeights.remove, { params: { id } })
    for (const { id } of await fats()) await app.ask(measurements.remove, { params: { id } })

    const from = { source: 'health', sourceApp: 'Scale' } as const
    const weight = await app.ask(bodyWeights.save, { body: { date: '2026-11-02', weightKg: 80, ...from } })
    const fat = await app.ask(measurements.save, { body: { date: '2026-11-02', kind: 'bodyFat', value: 18, ...from } })
    expect(weight.item).toMatchObject(from)
    expect(fat.item).toMatchObject(from)

    // the 3rd was not undone, so it stays away
    const body = {
      weight: [reading('2026-11-02T06:50', 79.5), reading('2026-11-03T07:00', 81)],
      bodyFat: [reading('2026-11-02T06:50', 17)],
    }
    expect(await save(body)).toEqual({ changed: { weight: 1, bodyFat: 1 } })
    expect(await weights()).toMatchObject([{ date: '2026-11-02', weightKg: 79.5 }])
  })

  it('leaves out what no body weighs', async () => {
    const body = {
      weight: [reading('2026-11-02T07:00', 3), reading('2026-11-03T07:00', 900)],
      bodyFat: [reading('2026-11-02T07:00', 0)],
    }
    expect(await save(body)).toEqual({ changed: { weight: 0, bodyFat: 0 } })
  })

  it.each([
    ['a month 13', { weight: [reading('2026-13-02T07:00', 80)] }],
    ['a time in words', { weight: [reading('yesterday', 80)] }],
    ['a reading of no app', { weight: [{ at: '2026-11-02T07:00', value: 80 }] }],
    ['steps', { steps: [] }],
  ])('refuses %s', async (_what, body) => {
    expect(await app.refusal(healthReadings.save, { body })).toBe('invalid_input')
  })
})
