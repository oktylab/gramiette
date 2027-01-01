import { describe, expect } from 'vitest'
import { type NutrientItem, nutrients, type NutrientReport } from '@/shared/schemas/nutrients/nutrients'
import { addDays } from '@/shared/utils/days'
import { type DayInput, days } from '@/shared/schemas/diary/days'
import type { DriCode } from '@/shared/enums/nutrients'
import { profile } from '@/shared/schemas/profile/profile'
import { ateFor, ateOn, END, MAN_PROFILE } from '../../plugins/builders/nutrientDays'
import { ate, person } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('report', ({ app }) => (from = addDays(END, -6), to = END): Promise<NutrientReport> => {
    return app.ask(nutrients.report, { query: { from, to } })
  })
  .extend('about', ({ report }) => async (code: DriCode, to = END): Promise<NutrientItem | undefined> => {
    return (await report(addDays(to, -6), to)).items.find((item) => item.code === code)
  })
  .extend('says', ({ app }) => async (daysAgo: number, body: DayInput): Promise<void> => {
    await app.ask(days.change, { params: { date: addDays(END, -daysAgo) }, body })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is said about a nutrient', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits for enough days, and then tells low from close, enough and too much', async ({ app, report, about }) => {
    await person(MAN_PROFILE)
    const nothing = await report()
    expect(nothing).toMatchObject({ days: 0, loggedDays: 0 })
    expect(new Set(nothing.items.map(({ status }) => status))).toEqual(new Set(['unknown']))

    const bowl = { energy: 2200, iron: 3, calcium: 800, vitamin_c: 120, magnesium: 100, sodium: 2100 }
    await ateOn(app, END, bowl)
    const early = { status: 'unknown', verdict: 'collecting', judged: { days: 1, needed: 7 } }
    expect(await about('iron'), 'one day, whatever it held').toMatchObject(early)
    for (let back = 1; back < 14; back++) await ateOn(app, addDays(END, -back), bowl)

    const facts = { system: 'efsa', sex: 'male', age: 30, lifeStage: 'none' }
    expect(await report()).toMatchObject({ days: 7, loggedDays: 7, finishedDays: 7, ...facts })
    expect(await about('iron'), 'under the 6 mg that half of all men need').toMatchObject({
      avg: 3,
      reference: 11,
      ar: 6,
      pct: 27,
      basis: 'PRI',
      status: 'low',
      verdict: 'low',
      judged: { days: 14, needed: 7, assumed: false, avg: 3 },
      sources: [{ name: 'Lentil bowl', share: 1 }],
    })
    expect(await about('calcium')).toMatchObject({ reference: 950, status: 'close', verdict: 'between' })
    expect(await about('vitamin_c')).toMatchObject({ reference: 110, status: 'good' })
    const noShortage = { reference: 350, ar: null, verdict: 'between', neverLow: true }
    expect(await about('magnesium'), 'nobody knows what half of all men need').toMatchObject(noShortage)
    expect(await about('sodium')).toMatchObject({ limit: true, reference: 2000, status: 'high' })
    await app.ask(profile.change, { body: { settings: { nutrientSystem: 'dri' } } })
    const kept = { reference: 2300, status: 'unknown', verdict: 'no_excess_seen' }
    expect(await about('sodium'), 'a limit is never proven kept').toMatchObject(kept)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('needs longer for some, and says where the days are a guess of ours', async ({ report }) => {
    const { items } = await report()
    const needed = Object.fromEntries(items.map(({ code, judged }) => [code, judged.needed]))
    expect(needed).toMatchObject({ iron: 7, vitamin_c: 14, selenium: 28, vitamin_d: 90, caffeine: 1 })
    const guessed = items.filter(({ judged }) => judged.assumed).map(({ code }) => code)
    const ours = ['copper', 'iodine', 'manganese', 'selenium', 'vitamin_b5', 'vitamin_b7']
    expect(guessed.toSorted()).toEqual(ours)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('claims a shortage only when most of the food states the nutrient, and the days are alike', async ({
    app,
    about,
  }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 1700 }, { days: 14, name: 'Scanned pizza' })
    await ateFor(app, { energy: 500, iron: 3, vitamin_c: 120 }, { days: 14 })
    const pizza = { status: 'unknown', verdict: 'unknown', coverage: 0.23 }
    expect(await about('iron'), 'a food without the value is no zero').toMatchObject(pizza)
    expect(await about('zinc')).toMatchObject({ avg: 0, verdict: 'unknown', coverage: 0 })
    expect(await about('vitamin_c'), 'enough is enough from a part of the food').toMatchObject({ status: 'good' })

    const [halfStated, mostStated] = [addDays(END, -40), addDays(END, -80)]
    const [alike, unlike] = [addDays(END, -120), addDays(END, -160)]
    for (let back = 0; back < 14; back++) {
      await ateOn(app, addDays(halfStated, -back), { energy: 1580, iron: 3 })
      await ateOn(app, addDays(halfStated, -back), { energy: 420 }, 'Scanned pizza')
      await ateOn(app, addDays(mostStated, -back), { energy: 1600, iron: 3 })
      await ateOn(app, addDays(mostStated, -back), { energy: 400 }, 'Scanned pizza')
      await ateOn(app, addDays(alike, -back), { energy: 2000, iron: 5 })
      await ateOn(app, addDays(unlike, -back), { energy: 2000, iron: back % 2 ? 10 : 0 })
    }
    expect(await about('iron', halfStated), '79 % of the energy').toMatchObject({ verdict: 'unknown' })
    expect(await about('iron', mostStated), '80 %').toMatchObject({ verdict: 'low' })
    expect(await about('iron', alike)).toMatchObject({ judged: { avg: 5 }, verdict: 'low' })
    expect(await about('iron', unlike), 'the same average').toMatchObject({ judged: { avg: 5 }, verdict: 'between' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the three foods that brought most of it, and none that brought nothing', async ({ app, about }) => {
    const brought = { Tofu: 2, Oats: 3, Kale: 1, Bread: 2.5, Sugar: 0 }
    for (const [name, iron] of Object.entries(brought)) await ateOn(app, END, { energy: 300, iron }, name)
    await ateOn(app, addDays(END, -1), { energy: 300, iron: 1.5 }, 'Tofu')
    expect((await about('iron'))?.sources).toEqual([
      { name: 'Tofu', share: 0.35 },
      { name: 'Oats', share: 0.3 },
      { name: 'Bread', share: 0.25 },
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the days it is judged by', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are whole ones: a small day, one said to be partial and one with unknown food are left out', async ({
    app,
    report,
    about,
    says,
  }) => {
    const all = addDays(END, -7)
    await person(MAN_PROFILE)
    for (let back = 1; back <= 8; back++) await ateOn(app, addDays(END, -back), { energy: 2200, iron: 12 })
    await ateOn(app, END, { energy: 80, iron: 0 }, 'Apple')
    expect(await report()).toMatchObject({ days: 6, finishedDays: 6, loggedDays: 7 })
    expect(await about('iron')).toMatchObject({ avg: 12, status: 'good', judged: { days: 8 } })
    await says(0, { status: 'complete' })
    const whole = await report(all)
    expect(whole).toMatchObject({ days: 8, finishedDays: 8 })
    expect(whole.items.find((item) => item.code === 'iron')?.avg, '7 × 12 over 8 days').toBe(10.5)
    await says(1, { status: 'partial' })
    expect((await report(all)).finishedDays).toBe(7)
    await ateOn(app, addDays(END, -2), { iron: 1 }, 'Soup of the day')
    expect((await report(all)).finishedDays, 'an entry without calories').toBe(6)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('end with the day of the phone, also around midnight', async ({ app }) => {
    const [yesterday, tomorrow] = [addDays(TODAY, -1), addDays(TODAY, 1)]
    const id = await person()
    await ate(id, yesterday, [2000, 2000])
    const isFinished = async (day: string, date: string): Promise<unknown> => {
      const query = { from: day, to: day, date }
      const { finishedDays } = await app.ask(nutrients.report, { query })
      const history = await app.ask(nutrients.history, { params: { code: 'iron' }, query })
      return [finishedDays, history.days[0]?.finished]
    }
    expect(await isFinished(TODAY, TODAY)).toEqual([0, false])
    expect(await isFinished(TODAY, tomorrow), 'ahead of UTC').toEqual([1, true])
    expect(await isFinished(yesterday, yesterday), 'behind UTC').toEqual([0, false])
    expect(await isFinished(yesterday, TODAY)).toEqual([1, true])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are a range of two years at most', async ({ app }) => {
    const wrong = {
      'ends before it starts': { from: '2026-12-03', to: '2026-12-01' },
      'begins in words': { from: 'yesterday', to: '2026-12-01' },
      'has no end': { from: '2026-12-01' },
      'is too long': { from: '2024-12-01', to: '2026-12-03' },
    }
    for (const [what, query] of Object.entries(wrong))
      expect.soft(await app.refusal(nutrients.report, { query }), what).toBe('invalid_range')
  })
})
