import { describe, expect } from 'vitest'
import { readings, type ReadingInput } from '@/shared/schemas/body/readings'
import { profile } from '@/shared/schemas/profile/profile'
import { newcomer } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('starts', ({ app }) => async (unitSystem: 'metric' | 'imperial' = 'metric'): Promise<void> => {
    const facts = { sex: 'male', birthYear: 1996, heightCm: 180, unitSystem } as const
    await app.ask(profile.change, { body: { ...facts, settings: { onboarded: true } } })
  })
  .extend('measured', ({ app }) => async (kind: ReadingInput['kind'], values: Record<string, number>) => {
    for (const [date, value] of Object.entries(values)) await app.ask(readings.add, { body: { date, kind, value } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the measurements', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin with the waist, and with the neck they say how much of the body is fat', async ({ app, page, starts }) => {
    await starts()
    await page.open('/body')
    expect(page.text()).toMatch(/^Measurements Measure/)
    await page.tap('Measure')
    expect(page.sheet()).toBe(
      'Measure Today Waist cm More places Hips cm Chest cm Neck cm Arm cm Thigh cm Body fat % Save',
    )
    await page.type('Waist', '90')
    await page.tap('More places')
    await page.type('Neck', '38')
    await page.tap('Save')
    expect(page.text()).toContain('Waist All 90 cm Waist to height 0.5 Waist Date Waist Mon 28 Dec 90 cm')
    expect(page.text(), 'by the equation of the US Navy, 19.8 %').toContain(
      'Neck 28 Dec 38 cm Body fat From waist and neck ~20 %',
    )
    const { items } = await app.ask(readings.list, { query: { from: TODAY, to: TODAY } })
    expect(items.map(({ kind, value }) => `${kind} ${value}`).sort()).toEqual(['neck 38', 'waist 90'])
    await page.open('/progress')
    expect(page.row(/^Measurements/)).toBe('Waist 90 cm')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say what each has done since the first, and take one back', async ({ page, starts, measured }) => {
    await starts()
    await measured('waist', { '2026-11-28': 92.5, '2026-12-10': 91, [TODAY]: 90 })
    await measured('neck', { '2026-12-18': 38, [TODAY]: 38 })
    await measured('arm', { '2026-12-08': 36, [TODAY]: 35 })
    await page.open('/body')
    expect(page.text()).toContain('Neck The same for 10 days 38 cm Arm −1 cm in 20 days 35 cm')
    await page.tap('All')
    expect(page.sheet()).toContain('28 Dec 2026 90 cm 10 Dec 2026 91 cm 28 Nov 2026 92.5 cm')
    await page.tap('Delete, Thu 10 Dec')
    expect(page.sheet()).toContain('28 Dec 2026 90 cm 28 Nov 2026 92.5 cm')
    await page.tap('Undo')
    expect(page.sheet()).toContain('10 Dec 2026 91 cm')
    await page.tap('Close')
    await page.tap(/^Arm/)
    expect(page.sheet()).toBe('Arm Arm Date Arm Tue 8 Dec 36 cm Mon 28 Dec 35 cm 28 Dec 2026 35 cm 8 Dec 2026 36 cm')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('need the hips of a woman too', async ({ app, page, starts, measured }) => {
    await starts()
    await app.ask(profile.change, { body: { sex: 'female', heightCm: 170 } })
    await measured('neck', { [TODAY]: 33 })
    await measured('waist', { [TODAY]: 76 })
    await page.open('/body')
    expect(page.text()).not.toContain('Body fat')
    await page.tap('Measure')
    await page.tap('More places')
    await page.type('Hips', '102')
    await page.tap('Save')
    expect(page.text(), 'by the equation of the US Navy, 29.6 %').toMatch(/Body fat From waist.* ~30 %/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('take the fat that was measured over every estimate', async ({ app, page, starts, measured }) => {
    await starts()
    await measured('bodyFat', { '2026-12-20': 21, [TODAY]: 19 })
    await page.open('/body')
    expect(page.text(), 'before anything else is known').toContain('Body fat Measured 19 % All')
    await measured('waist', { [TODAY]: 90 })
    await measured('neck', { [TODAY]: 38 })
    await newcomer(app)
    await page.open('/progress')
    await page.open('/body')
    expect(page.text(), 'and with the weight').toContain('Body fat Measured 19 % All')
    await page.tap('Body fat')
    expect(page.sheet()).toContain('An estimate, about 3 points either way.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are in inches for who measures in them', async ({ app, page, starts, measured }) => {
    await starts('imperial')
    await measured('waist', { '2026-11-28': 91.44, '2026-12-10': 90 })
    await page.open('/body')
    await page.tap('Measure')
    await page.type('Waist', '35')
    await page.tap('Save')
    expect(page.text()).toContain('Waist All 35 in Waist to height 0.49')
    const { items } = await app.ask(readings.list, { query: { from: TODAY, to: TODAY } })
    expect(items[0]?.value).toBeCloseTo(88.9, 1)
  })
})
