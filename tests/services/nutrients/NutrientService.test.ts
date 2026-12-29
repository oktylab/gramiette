import { describe, expect } from 'vitest'
import { days } from '@/contracts/days'
import { nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { ateFor, ateOn, END, MAN_PROFILE } from '../../plugins/builders/nutrientDays'
import { person } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/** `report(from)`: of the days up to END, a week when nothing is said; `about(code)`: what that week says of a nutrient */
const it = base
  .extend(
    'report',
    ({ app }) =>
      (from = addDays(END, -6)) =>
        app.ask(nutrients.report, { query: { from, to: END } }),
  )
  .extend(
    'about',
    ({ report }) =>
      async (code: DriCode) =>
        (await report()).items.find((item) => item.code === code),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('report, what is said about a nutrient', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('14 finished days: low under the average requirement, "close" between it and the target', async ({
    app,
    report,
    about,
  }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, iron: 3, calcium: 800, vitamin_c: 120, magnesium: 100 }, { days: 14 })
    expect(await report()).toMatchObject({
      days: 7,
      finishedDays: 7,
      system: 'efsa',
      sex: 'male',
      age: 30,
      lifeStage: 'none',
    })
    expect(await about('iron')).toMatchObject({
      avg: 3,
      reference: 11,
      ar: 6,
      basis: 'PRI',
      status: 'low',
      verdict: 'low',
      judged: { days: 14, needed: 7, assumed: false, avg: 3 },
      sources: [{ name: 'Lentil bowl', share: 1 }],
    })
    expect(await about('calcium')).toMatchObject({ reference: 950, status: 'close', verdict: 'between' })
    expect(await about('vitamin_c')).toMatchObject({ reference: 110, status: 'good' })
    // Europe has no average requirement for magnesium: far under it is still not "low"
    expect(await about('magnesium')).toMatchObject({ reference: 350, ar: null, verdict: 'between', neverLow: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one logged day says nothing yet, whatever it held', async ({ app, about }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, iron: 0, vitamin_c: 500 }, { days: 1 })
    expect(await about('iron')).toMatchObject({
      status: 'unknown',
      verdict: 'collecting',
      judged: { days: 1, needed: 7 },
    })
    expect(await about('vitamin_c')).toMatchObject({ avg: 500, verdict: 'collecting' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('foods without the value are not zeros', async ({ app, about }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 1700 }, { days: 10, name: 'Scanned pizza' })
    await ateFor(app, { energy: 500, iron: 3 }, { days: 10 })
    // 500 of 2200 kcal state it
    expect(await about('iron')).toMatchObject({ status: 'unknown', verdict: 'unknown', coverage: 0.23 })
    expect(await about('zinc')).toMatchObject({ avg: 0, verdict: 'unknown', coverage: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a day far under your usual is left out until you say it was complete', async ({ app, report, about }) => {
    const all = addDays(END, -7)
    await person(MAN_PROFILE)
    for (let back = 1; back <= 8; back++) await ateOn(app, addDays(END, -back), { energy: 2200, iron: 12 })
    await ateOn(app, END, { energy: 80, iron: 0 }, 'Apple')
    expect(await report()).toMatchObject({ days: 6, finishedDays: 6, loggedDays: 7 })
    expect(await about('iron')).toMatchObject({ avg: 12, status: 'good', judged: { days: 8 } })

    await app.ask(days.save, { params: { date: END }, body: { status: 'complete' } })
    const whole = await report(all)
    expect(whole).toMatchObject({ days: 8, finishedDays: 8 })
    // seven days of 12 and one of 0
    expect(whole.items.find((item) => item.code === 'iron')?.avg).toBe(10.5)

    // and a normal looking day you called unfinished is out
    await app.ask(days.save, { params: { date: addDays(END, -1) }, body: { status: 'partial' } })
    expect((await report(all)).finishedDays).toBe(7)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('an entry without calories leaves its day open', async ({ app, about }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, iron: 12 }, { days: 7 })
    await ateOn(app, END, { iron: 1 }, 'Soup of the day')
    expect(await about('iron')).toMatchObject({ verdict: 'collecting', judged: { days: 6 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('nothing logged: an empty report, no claims', async ({ report }) => {
    await person(MAN_PROFILE)
    const { days: counted, items } = await report()
    expect(counted).toBe(0)
    expect(new Set(items.map((item) => item.status))).toEqual(new Set(['unknown']))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sodium can be too high, never "covered"', async ({ app, about }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, sodium: 2100 }, { days: 7 })
    expect(await about('sodium')).toMatchObject({ limit: true, reference: 2000, status: 'high' })
    await app.ask(profile.change, { body: { settings: { nutrientSystem: 'dri' } } })
    expect(await about('sodium')).toMatchObject({ reference: 2300, status: 'unknown', verdict: 'no_excess_seen' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<Record<string, string>>([
    { from: '2026-12-03', to: '2026-12-01' },
    { from: 'yesterday', to: '2026-12-01' },
    { from: '2026-12-01' },
    // one day more than the 731 of two years
    { from: '2024-12-01', to: '2026-12-03' },
  ])('refuses the range %j', async (query, { app }) => {
    expect(await app.refusal(nutrients.report, { query })).toBe('invalid_range')
  })
})
