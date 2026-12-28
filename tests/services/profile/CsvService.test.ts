import { afterEach, describe, expect, it, vi } from 'vitest'
import { bodyWeights } from '@/contracts/bodyWeights'
import { dataFiles } from '@/contracts/dataFiles'
import { days } from '@/contracts/days'
import { diaryEntries } from '@/contracts/diaryEntries'
import { measurements } from '@/contracts/measurements'
import type { Sent } from '@/core/endpoint'
import { record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const BOM = '\uFEFF'

describe('CsvService', () => {
  const app = openApp()

  // without the mark that tells a spreadsheet how the file is written
  async function linesOf(kind: string): Promise<string[]> {
    const { text } = await app.file(dataFiles.export, { query: { format: 'csv', kind } })
    expect(text.startsWith(BOM)).toBe(true)
    return text.slice(BOM.length).split('\r\n').slice(0, -1)
  }

  afterEach(() => void vi.useRealTimers())

  it('writes the diary with a column for each nutrient that is in it, and nothing where it is not known', async () => {
    const [curry = ''] = await stored(
      record({
        name: 'Curry',
        brand: 'Chez Lina',
        nutrients: { energy: 140, fibre: 2.5 },
        servings: [{ id: 'tub', label: 'tub, large', quantity: 400, unit: 'g' }],
      }),
    )
    const eat = (entry: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<unknown> =>
      app.ask(diaryEntries.add, {
        body: { date: '2026-02-03', mealSlot: 'dinner', amount: 0.5, unit: 'serving:tub', ...entry },
      })
    await eat({ foodId: curry })
    await eat({
      mealSlot: 'snacks',
      amount: 1,
      unit: 'serving',
      estimated: true,
      custom: { name: '+1 "energy" ball', nutrients: { energy: 96, iron: 0.75 } },
    })

    // 200 g of the curry
    expect(await linesOf('diary')).toEqual([
      'date,meal,name,brand,amount,unit,grams_or_ml,estimated,energy_kcal,fibre_g,iron_mg',
      '2026-02-03,dinner,Curry,Chez Lina,0.5,"tub, large",200,false,280,5,',
      `2026-02-03,snacks,"'+1 ""energy"" ball",,1,serving,,true,96,,0.75`,
    ])
  })

  it('writes the body and the days', async () => {
    const date = '2026-02-03'
    await app.ask(bodyWeights.save, { body: { date, weightKg: 58.35, note: 'after a run; dry' } })
    await app.ask(measurements.save, { body: { date, kind: 'thigh', value: 54.5 } })
    await app.ask(measurements.save, { body: { date, kind: 'bodyFat', value: 23 } })
    await app.ask(days.save, {
      params: { date },
      body: { status: 'complete', tags: ['poorSleep', 'period'], note: null },
    })

    expect(await linesOf('weights')).toEqual(['date,weight_kg,note,source', `${date},58.35,"after a run; dry",`])
    const [heads, ...sizes] = await linesOf('measurements')
    expect(heads).toBe('date,kind,value,unit,source')
    expect(sizes.toSorted()).toEqual([`${date},bodyFat,23,%,`, `${date},thigh,54.5,cm,`])
    // the tags in the order the app shows them
    expect(await linesOf('days')).toEqual(['date,status,tags,note', `${date},complete,period poorSleep,`])
  })

  it('refuses a kind there is none of', async () => {
    for (const kind of ['passwords', '', 'toString'])
      expect(await app.refusal(dataFiles.export, { query: { format: 'csv', kind } })).toBe('bad_kind')
  })

  it('is a file with a name of its own', async () => {
    const { name, type } = await app.file(dataFiles.export, { query: { format: 'csv' } })
    expect(type).toBe('text/csv; charset=utf-8')
    expect(name).toMatch(/^portion-diary-\d{4}-\d{2}-\d{2}\.csv$/)
  })

  it('is saved under the day of the phone, also just after midnight', async () => {
    vi.useFakeTimers({ now: new Date(2026, 9, 15, 0, 30), toFake: ['Date'] })
    const { name, type } = await app.file(dataFiles.export, { query: { format: 'csv' } })
    expect([name, type]).toEqual(['portion-diary-2026-10-15.csv', 'text/csv; charset=utf-8'])
    vi.setSystemTime(new Date(2026, 9, 15, 23, 30))
    expect((await app.file(dataFiles.export, {})).name).toBe('portion-export-2026-10-15.json')
  })
})
