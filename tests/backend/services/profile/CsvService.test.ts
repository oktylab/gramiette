import { describe, expect, vi } from 'vitest'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { days } from '@/shared/schemas/diary/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { readings } from '@/shared/schemas/body/readings'
import type { Sent } from '@/shared/core/endpoint'
import { record } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('date', '2026-02-03').extend('linesOf', ({ app }) => async (kind: string): Promise<string[]> => {
  const { text } = await app.file(dataFiles.export, { query: { format: 'csv', kind } })
  return text
    .replace(/^\uFEFF/, '')
    .split('\r\n')
    .slice(0, -1)
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('export, as a table', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts with the mark that tells a spreadsheet how it is written', async ({ app }) => {
    const { text } = await app.file(dataFiles.export, { query: { format: 'csv', kind: 'weights' } })
    expect(text).toMatch(/^\uFEFFdate,/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes the diary with a column for each nutrient that is in it, and nothing where it is not known', async ({
    app,
    date,
    linesOf,
  }) => {
    const curry = await app.stored(
      record({
        name: 'Curry',
        brand: 'Chez Lina',
        nutrients: { energy: 140, fibre: 2.5 },
        servings: [{ id: 'tub', label: 'tub, large', quantity: 400, unit: 'g' }],
      }),
    )
    const eat = (entry: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<unknown> =>
      app.ask(diaryEntries.add, {
        body: { date, mealSlot: 'dinner', amount: 0.5, unit: 'serving:tub', ...entry },
      })
    await eat({ foodId: curry })
    const custom = { name: '+1 "energy" ball', nutrients: { energy: 96, iron: 0.75 } }
    await eat({ mealSlot: 'snacks', amount: 1, unit: 'serving', estimated: true, custom })

    expect(await linesOf('diary')).toEqual([
      'date,meal,name,brand,amount,unit,grams_or_ml,estimated,energy_kcal,fibre_g,iron_mg',
      '2026-02-03,dinner,Curry,Chez Lina,0.5,"tub, large",200,false,280,5,',
      `2026-02-03,snacks,"'+1 ""energy"" ball",,1,serving,,true,96,,0.75`,
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes the body and the days', async ({ app, date, linesOf }) => {
    await app.ask(readings.add, { body: { date, kind: 'weight', value: 58.35, note: 'after a run; dry' } })
    await app.ask(readings.add, { body: { date, kind: 'thigh', value: 54.5 } })
    await app.ask(readings.add, { body: { date, kind: 'bodyFat', value: 23 } })
    await app.ask(days.change, {
      params: { date },
      body: { status: 'complete', tags: ['poorSleep', 'period'], note: null },
    })

    expect(await linesOf('weights')).toEqual(['date,weight_kg,note,source', `${date},58.35,"after a run; dry",`])
    const [heads, ...sizes] = await linesOf('measurements')
    expect(heads).toBe('date,kind,value,unit,source')
    expect(sizes.toSorted()).toEqual([`${date},bodyFat,23,%,`, `${date},thigh,54.5,cm,`])
    expect(await linesOf('days')).toEqual(['date,status,tags,note', `${date},complete,period poorSleep,`])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a kind there is none of', async ({ app }) => {
    for (const kind of ['passwords', '', 'toString'])
      expect(await app.refusal(dataFiles.export, { query: { format: 'csv', kind } })).toBe('bad_kind')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('export, the name of the file', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a file with a name of its own', async ({ app }) => {
    const { name, type } = await app.file(dataFiles.export, { query: { format: 'csv' } })
    expect(type).toBe('text/csv; charset=utf-8')
    expect(name).toMatch(/^gramiette-diary-\d{4}-\d{2}-\d{2}\.csv$/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is saved under the day of the phone, also just after midnight', async ({ app }) => {
    vi.useFakeTimers({ now: new Date(2026, 9, 15, 0, 30), toFake: ['Date'] })
    const { name, type } = await app.file(dataFiles.export, { query: { format: 'csv' } })
    expect([name, type]).toEqual(['gramiette-diary-2026-10-15.csv', 'text/csv; charset=utf-8'])
    vi.setSystemTime(new Date(2026, 9, 15, 23, 30))
    expect((await app.file(dataFiles.export, {})).name).toBe('gramiette-export-2026-10-15.json')
  })
})
