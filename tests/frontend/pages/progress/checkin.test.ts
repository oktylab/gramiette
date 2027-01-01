import { describe, expect } from 'vitest'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { type GoalInput, goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import { lived, person } from '../../../plugins/builders/pastWeeks'
import { losing, newcomer } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('answered', ({ app }) => async (): Promise<[status: string, energy: number | undefined][]> => {
    const { items } = await app.ask(checkIns.list, {})
    return items.map(({ status, applied }) => [status, applied?.energy])
  })
  .extend('eatsNow', ({ app }) => async (): Promise<number | undefined> => {
    return (await app.ask(targets.get, { params: { date: TODAY } })).base?.energy
  })
  .extend('wants', ({ app }) => async (goal: Pick<GoalInput, 'kind' | 'pctPerWeek' | 'targetKg'>): Promise<void> => {
    const since = { pace: 'normal', startedOn: '2026-11-19' } as const
    await app.ask(goals.add, { query: { date: TODAY }, body: { ...goal, ...since } })
  })
  .extend('loses', ({ app }) => async (burn: number, kcal: number): Promise<void> => {
    await lived(await person(), { days: 40, burn, deficit: 440 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    const body = { targets: { energy: kcal }, source: 'plan' } as const
    await app.ask(targets.save, { params: { date: '2026-11-19' }, body })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the check-in', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('raises the target of who eats more and stays the same, and is done for a week', async ({
    app,
    page,
    answered,
    eatsNow,
  }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await page.open('/progress')
    expect(page.text()).toContain(
      'Raise your target Your weight holds. The plan is to lose 0.4 kg. 2,250 → 2,330 kcal Check in',
    )
    await page.tap('Check in')
    expect(page.text()).toContain('Raise your target You ate about 620 kcal over the target.')
    expect(page.text()).toContain(
      'Last 21 days Eaten a day 2,880 kcal Burned a day ~2,860 kcal Target 2,250 2,330 kcal ' +
        'Protein 125 g Carbs 310 g Fat 65 g',
    )
    await page.tap('Use 2,330')
    expect(document.location.pathname).toBe('/progress')
    expect(page.text()).toContain('Saved')
    expect(page.text()).toContain('On course Your weight holds. The plan is to lose 0.4 kg, too close to change')
    expect(page.text()).toContain('Next check-in 4 January')
    expect(page.has('Check in')).toBe(false)
    expect(await answered()).toEqual([['accepted', 2330]])
    expect(await eatsNow()).toBe(2330)
    await page.open('/progress/checkin')
    expect(page.text()).toContain('Target 2,330 kcal Protein 125 g')
    expect(page.has(/^(Use|Keep)/), 'it was answered').toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the target alone when the person says so', async ({ app, page, answered, eatsNow }) => {
    await losing(app, { days: 40, burn: 2100, kcal: 2250 })
    await page.open('/progress/checkin')
    expect(page.text()).toContain('Lower your target Your target is above what you burn.')
    expect(page.has('Use 1,790')).toBe(true)
    await page.tap('Keep 2,250')
    expect(page.text()).toContain('Check-in done Your weight holds.')
    expect(page.text()).toContain('Kept as it was')
    expect(await answered()).toEqual([['skipped', undefined]])
    expect(await eatsNow()).toBe(2250)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of a new way of eating waits, for the scale shows water', async ({ app, page, answered }) => {
    await losing(app, { days: 12, burn: 2200, kcal: 2250 })
    await page.open('/progress/checkin')
    expect(page.text()).toContain('Too early to tell In the first 4 weeks the scale mostly shows water')
    await page.tap('Keep going')
    expect(await answered()).toEqual([['accepted', 2250]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of who has reached the goal goes over to holding the weight', async ({ app, page, wants, eatsNow }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await wants({ kind: 'lose', pctPerWeek: -0.5, targetKg: 80 })
    await page.open('/progress')
    expect(page.text()).toContain('You are there Your trend is at 79.7 kg.')
    await page.tap('Check in')
    await page.tap('Switch to maintain')
    expect(page.text()).toContain('Days in range 30 of 30')
    expect((await app.ask(goals.list, {})).current).toMatchObject({ kind: 'maintain', targetKg: 80 })
    expect(await eatsNow()).toBe(2690)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells who wants to gain that the target is too low', async ({ app, page, wants }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await wants({ kind: 'gain', pctPerWeek: 0.25, targetKg: 85 })
    await page.open('/progress')
    expect(page.text()).toContain('Raise your target Your weight holds. The plan is to gain 0.2 kg.')
    await page.tap('Check in')
    expect(page.text()).toContain('Your target is below what you burn.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells two paces apart that are nearly the same, and when the goal comes at this one', async ({
    page,
    wants,
    loses,
  }) => {
    await loses(2900, 2100)
    await wants({ kind: 'lose', pctPerWeek: -0.5, targetKg: 70 })
    await page.open('/progress')
    expect(page.text()).toContain('You lose 0.42 kg a week. The plan is to lose 0.39 kg. 2,100 → 2,290 kcal')
    expect(page.text()).toContain('Goal, at this rate 3 September')
    await page.tap('30 days')
    expect(page.sheet(), 'which the goal is shown up to').toContain('This goal 19 Nov 2026 to 3 Sept 2027')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a target that goes as planned, and says so', async ({ page, wants, loses, answered }) => {
    await loses(2900, 2460)
    await wants({ kind: 'lose', pctPerWeek: -0.5, targetKg: 70 })
    await page.open('/progress/checkin')
    expect(page.text()).toContain('On course You lose 0.4 kg a week, as planned. Last 21 days')
    await page.tap('Keep 2,460')
    expect(await answered()).toEqual([['accepted', 2460]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes no lower than a man should eat, and doubts a diary that is too short', async ({ page, wants, loses }) => {
    await loses(1700, 1260)
    await wants({ kind: 'lose', pctPerWeek: -0.75, targetKg: 70 })
    await page.open('/progress/checkin')
    expect(page.text()).toContain(
      'Raise your target You lose 0.4 kg a week. The plan is to lose 0.2 kg. Limited by your lowest calories. ' +
        'The log may be missing food: the burn looks too low.',
    )
    expect(page.has('Use 1,500')).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('first gets to know the person, and says what it still needs', async ({ app, page }) => {
    await newcomer(app)
    const goal = { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, targetKg: 60 } as const
    await app.ask(goals.add, { query: { date: TODAY }, body: goal })
    await page.open('/progress/checkin')
    expect(page.text()).toContain('Getting to know you 0 of 7 days, 1 of 4 weigh-ins')
    expect(page.text()).toContain('Next check-in 4 January')
    await page.tap('Log weight')
    await page.type('Weight', '69.6')
    await page.tap('Save')
    expect(page.text(), 'of the same day').toContain('1 of 4 weigh-ins')
    await page.tap('Progress')
    expect(page.text()).toContain('Weight 69.6 kg Goal 9 September')
  })
})
