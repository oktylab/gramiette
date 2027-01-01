import { describe, expect } from 'vitest'
import { readings } from '@/shared/schemas/body/readings'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import { heavyWorker, lived, person, weighed } from '../../../plugins/builders/pastWeeks'
import { losing } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('toTheResult', ({ page }) => async (): Promise<string[]> => {
  await page.open('/you')
  await page.open('/welcome?from=settings')
  const read = [page.text()]
  while (!page.has('Use these targets')) {
    await page.tap('Continue')
    read.push(page.text())
    if (read.length > 9) throw new Error(`the setup does not end: ${read.join(' | ')}`)
  }
  return read
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the setup, run again', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows every answer, plans from the burn of the diary, and changes no goal nobody touched', async ({
    app,
    page,
    toTheResult,
  }) => {
    await lived(await person(), { days: 35, burn: 2400, deficit: 300 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    const goal = { kind: 'lose', pctPerWeek: -0.33, targetKg: 70, taper: false } as const
    await app.ask(goals.add, { query: { date: TODAY }, body: goal })
    const read = await toTheResult()
    expect(read[1]).toBe('When were you born? 1996 Continue')
    expect(read[3]).toBe('What do you weigh? 77.7 kg cm, kg ft, lb Continue')
    expect(read.at(-1), 'a pace from before is a custom one').toContain('A week 0.26 kg')
    await page.tap('Why this number')
    expect(page.sheet()).toBe(
      'Why this number You burn about 2,300 to 2,650 kcal a day, 1,760 kcal of it at rest. From your diary ' +
        'Going for 0.26 kg a week takes 310 kcal off. Read more',
    )
    await page.tap('Close')
    await page.tap('Use these targets')
    const { items, current } = await app.ask(goals.list, {})
    expect(items).toHaveLength(1)
    expect(current).toMatchObject({ ...goal, pace: null, kgPerWeek: null, reachOn: null, startedOn: TODAY })
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base?.energy).toBe(2160)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts on from the diary when the day has become a harder one', async ({ app, page, toTheResult }) => {
    await losing(app, { days: 6, burn: 2900, kcal: 2250 })
    const read = await toTheResult()
    expect(read.at(-1)).toContain('Your day 2,090 kcal a day')
    for (let step = 0; step < 4; step++) await page.tap('Back')
    await page.tap('Heavy physical work')
    while (!page.has('Use these targets')) await page.tap('Continue')
    expect(page.text(), 'a new first guess counts as much as the days of the diary do not know yet').toContain(
      'Your day 2,540 kcal a day',
    )
    while (!page.has('Close')) await page.tap('Back')
    await page.tap('Close')
    expect(document.location.pathname, 'left without a word').toBe('/you')
    expect((await app.ask(profile.get, {})).item.everyday).toBe('sitting')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes no weight for a new one that was only confirmed', async ({ app, page, toTheResult }) => {
    const id = await person({ sex: 'female', birthYear: 1990, heightCm: 165 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await weighed(id, addDays(TODAY, -20), 70)
    await app.ask(goals.add, { query: { date: TODAY }, body: { kind: 'maintain', pctPerWeek: 0 } })
    expect(await toTheResult()).toContain('What do you weigh? 70 kg cm, kg ft, lb Continue')
    await page.tap('Use these targets')
    const { items } = await app.ask(readings.list, { query: { from: addDays(TODAY, -30), to: TODAY } })
    expect(items.map(({ date, value }) => [date, value])).toEqual([['2026-12-08', 70]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a pace of their own, and takes a weight that has changed', async ({ app, page, toTheResult }) => {
    await heavyWorker(app, { pace: 'custom', kgPerWeek: -1 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    const read = await toTheResult()
    expect(read.at(-1)).toContain('A week 1 kg Reached 13 April A day 2410 kcal')
    for (let step = 0; step < 5; step++) await page.tap('Back')
    await page.type('What do you weigh?', '90')
    while (!page.has('Use these targets')) await page.tap('Continue')
    expect(page.text(), 'ten kilos in ten weeks').toContain('A week 1 kg Reached 8 March')
    await page.tap('Use these targets')
    expect((await app.ask(goals.list, {})).current).toMatchObject({ pace: 'custom', kgPerWeek: -1, targetKg: 80 })
    const { items } = await app.ask(readings.list, { query: { from: TODAY, to: TODAY } })
    expect(items.map(({ value }) => value)).toEqual([90])
  })
})
