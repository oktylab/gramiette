import { describe, expect, vi } from 'vitest'
import type { CsvKind } from '@/shared/enums/dataFiles'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { days } from '@/shared/schemas/diary/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { readings } from '@/shared/schemas/body/readings'
import type { Sent } from '@/shared/core/endpoint'
import { it as base } from '../../plugins/it'
import { record } from '../../plugins/builders/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-02-03')
  .extend('linesOf', ({ app }) => async (kind: string, days: object = {}): Promise<string[]> => {
    const { text } = await app.file(dataFiles.export, { query: { format: 'csv', kind, ...days } })
    return text.split('\r\n').slice(0, -1)
  })
  .extend('eat', ({ app, date }) => async (entry: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<void> => {
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'lunch', amount: 1, unit: 'serving', ...entry } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a table for a spreadsheet', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the diary with a column for each nutrient in it, and nothing where it is not known', async ({
    app,
    linesOf,
    eat,
  }) => {
    const servings = [{ id: 'tub', label: 'tub, large', quantity: 400, unit: 'g' }] as const
    const nutrients = { energy: 140, fibre: 2.5, vitamin_b9: 0.12349 }
    const food = { name: 'Curry', brand: 'Chez Lina', nutrients, servings: [...servings] }
    await eat({ foodId: await app.stored(record(food)), mealSlot: 'dinner', amount: 0.5, unit: 'serving:tub' })
    await eat({ estimated: true, custom: { name: '+1 "energy" ball', nutrients: { energy: 96, iron: 0.75 } } })
    const lines = await linesOf('diary')
    expect(lines[0], 'after the mark that tells a spreadsheet how it is written').toBe(
      '\uFEFFdate,meal,name,brand,amount,unit,grams_or_ml,estimated,energy_kcal,fibre_g,iron_mg,vitamin_b9_ug',
    )
    expect(lines.slice(1).toSorted()).toEqual([
      '2026-02-03,dinner,Curry,Chez Lina,0.5,"tub, large",200,false,280,5,,0.247',
      `2026-02-03,lunch,"'+1 ""energy"" ball",,1,serving,,true,96,,0.75,`,
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('runs no formula, and splits no text', async ({ linesOf, eat }) => {
    const texts = {
      '=SUM(A1)': "'=SUM(A1)",
      '-dash': "'-dash",
      '@home': "'@home",
      '=A1;B1': `"'=A1;B1"`,
      'salt; pepper': '"salt; pepper"',
      '6" roll': '"6"" roll"',
    }
    for (const name of Object.keys(texts)) await eat({ custom: { name, nutrients: { energy: 0 } } })
    const names = (await linesOf('diary')).slice(1).map((line) => line.replace(/^[^,]*,lunch,|,,1,serving,.*$/g, ''))
    expect(names.toSorted()).toEqual(Object.values(texts).toSorted())
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the weights, the measures and what was said about the days', async ({ app, date, linesOf }) => {
    await app.ask(readings.add, { body: { date, kind: 'weight', value: 58.35, note: 'after a run; dry' } })
    await app.ask(readings.add, { body: { date, kind: 'thigh', value: 54.5 } })
    await app.ask(readings.add, { body: { date, kind: 'bodyFat', value: 23 } })
    const body = { status: 'complete', tags: ['poorSleep', 'period'], note: null } as const
    await app.ask(days.change, { params: { date }, body: { ...body, tags: [...body.tags] } })
    expect(await linesOf('weights')).toEqual(['\uFEFFdate,weight_kg,note,source', `${date},58.35,"after a run; dry",`])
    const [heads, ...sizes] = await linesOf('measurements')
    expect(heads).toBe('\uFEFFdate,kind,value,unit,source')
    expect(sizes.toSorted()).toEqual([`${date},bodyFat,23,%,`, `${date},thigh,54.5,cm,`])
    expect(await linesOf('days')).toEqual(['\uFEFFdate,status,tags,note', `${date},complete,period poorSleep,`])
    for (const kind of ['passwords', '', 'toString'])
      expect.soft(await app.refusal(dataFiles.export, { query: { format: 'csv', kind } }), kind).toBe('bad_kind')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has only the days that are asked for, and says which days have something', async ({ app, linesOf, eat }) => {
    for (const date of ['2026-02-01', '2026-02-03', '2026-02-03', '2026-02-09'])
      await eat({ date, custom: { name: date, nutrients: { energy: 1 } } })
    await app.ask(readings.add, { body: { date: '2026-02-04', kind: 'weight', value: 60 } })
    await app.ask(readings.add, { body: { date: '2026-02-05', kind: 'waist', value: 70 } })
    const datesOf = async (kind: string, days: object): Promise<string[]> =>
      (await linesOf(kind, days)).slice(1).map((line) => line.slice(0, 10))
    expect(await datesOf('diary', { from: '2026-02-02', to: '2026-02-08' })).toEqual(['2026-02-03', '2026-02-03'])
    expect(await datesOf('diary', { from: '2026-02-03' })).toEqual(['2026-02-03', '2026-02-03', '2026-02-09'])
    expect(await datesOf('weights', { to: '2026-02-03' })).toEqual([])
    const wrong = { query: { format: 'csv', kind: 'diary', from: 'yesterday' } }
    expect(await app.refusal(dataFiles.export, wrong)).toBe('invalid_input')

    const filled = async (kind: CsvKind): Promise<unknown> => (await app.ask(dataFiles.days, { query: { kind } })).items
    expect(await filled('diary')).toEqual([
      { date: '2026-02-01', rows: 1 },
      { date: '2026-02-03', rows: 2 },
      { date: '2026-02-09', rows: 1 },
    ])
    expect(await filled('weights')).toEqual([{ date: '2026-02-04', rows: 1 }])
    expect(await filled('measurements')).toEqual([{ date: '2026-02-05', rows: 1 }])
    expect(await filled('days')).toEqual([])
    expect(await app.refusal(dataFiles.days, { query: { kind: 'passwords' } })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is saved under the day of the phone, just after midnight and just before', async ({ app }) => {
    vi.useFakeTimers({ now: new Date(2026, 9, 15, 0, 30), toFake: ['Date'] })
    const { name, type } = await app.file(dataFiles.export, { query: { format: 'csv' } })
    expect([name, type]).toEqual(['gramiette-diary-2026-10-15.csv', 'text/csv; charset=utf-8'])
    vi.setSystemTime(new Date(2026, 9, 15, 23, 30))
    expect((await app.file(dataFiles.export, {})).name).toBe('gramiette-export-2026-10-15.json')
  })
})
