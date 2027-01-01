import { describe, expect } from 'vitest'
import { foods } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { targets } from '@/shared/schemas/energy/targets'
import { TODAY } from '../../../plugins/clock'
import { newcomer, planned } from '../../../plugins/builders/planned'
import { plain } from '../../../plugins/builders/foods'
import { it } from '../../../plugins/onPages'
import { installed } from '../../../plugins/shippedTables'
import { network } from '../../../plugins/stubs/network'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the first page about a person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says beside each page what is set there, and leads to it', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    expect(page.text()).toContain('No plan yet Set up')
    expect(page.row('About me')).toBe('70.0 kg')
    expect(page.row('Reminders')).toBe('Off')
    await page.open('/settings/plan')
    expect(page.text(), 'without a goal').toContain('Goal Hold my weight')
    await page.tap('±2 %')
    await page.tap('Save')
    await page.open('/settings/notifications')
    await page.tap('Water')
    await page.tap('Every')
    expect(page.sheet()).toContain('30 min 1 h 1.5 h 2 h')
    await page.tap('1.5 h')
    await page.open('/you')
    expect(page.text()).toContain('You Hold my weight 2,090 kcal a day About me')
    expect(page.row('Reminders')).toBe('1 on')
    const { waterReminders } = (await app.ask(profile.get, {})).item.settings
    expect(waterReminders).toMatchObject({ enabled: true, everyMin: 90 })
    await page.tap(/2,090/)
    expect(page.value('Goal weight'), 'the plan').toBe('')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search of the settings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds a setting by its own words, by others for it and in the language of the person', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    const found = async (typed: string): Promise<string> => {
      await page.type('Search settings', typed)
      return page.text()
    }
    expect(await found('dark mode')).toContain('Theme')
    const health = await found('health connect')
    expect(health).toContain('Health Connect Data')
    expect(health).toContain('Read weight, body fat Data')
    expect(await found('SHOW calories')).toContain('Show calories')
    await found('forbes')
    expect(page.has(/General|^Data|My plan/), 'which no setting has').toBe(false)
    await found('water reminders')
    await page.tap('Water')
    expect(page.text()).toContain('Reminders')
    expect(document.querySelector('[data-found]')?.textContent, 'the row that was looked for lights up').toBe('Water')
    await page.tap('Back')
    expect(page.has('Search settings')).toBe(true)
    await found('gluten')
    await page.tap(/^Allergens/)
    expect(page.has('Gluten')).toBe(true)
    await page.tap('Back')
    expect(page.has('Search settings'), 'back to where the person was, not to the food settings').toBe(true)
    await found('carb cycling')
    await page.tap('Different by weekday')
    expect(document.querySelector('[data-found]')?.textContent).toContain('Different by weekday')
    await page.tap('The math')
    await page.tap('Back')
    expect(document.querySelector('[data-found]'), 'and not again on the way back').toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leads to a row that is there, whatever is found', async ({ app, page }) => {
    await planned(app)
    stubPhone('Health')
    const pages = {
      general: 'General',
      look: 'Appearance',
      food: 'Food search',
      body: 'About me',
      data: 'Data',
      notifications: 'Reminders',
      plan: 'My plan',
      how: 'The math',
      help: 'Help and about',
    }
    for (const [address, title] of Object.entries(pages)) {
      await page.open(`/settings/${address}`)
      const rows = [...document.querySelectorAll('[data-page] [id]')].map(({ id }) => `/settings/${address}#${id}`)
      await page.open('/you')
      await page.type('Search settings', title)
      const found = [...document.querySelectorAll(`a[href^="/settings/${address}#"]`)].map((one) =>
        one.getAttribute('href'),
      )
      expect.soft(found, title).not.toEqual([])
      expect.soft(rows, title).toEqual(expect.arrayContaining(found))
    }
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page about me', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps each fact, and works out with it what a normal day burns', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/body')
    await page.tap('Height')
    await page.type('Height', '20')
    await page.tap('Done')
    expect(page.text()).toContain('Between 100 cm and 250 cm')
    await page.type('Height', '170')
    expect(page.text(), 'until it is put right').not.toContain('Between 100 cm')
    await page.tap('Done')
    expect(page.row('Height')).toBe('170 cm')
    await page.tap('Name')
    expect(document.activeElement?.getAttribute('aria-label'), 'ready to be typed').toBe('Name')
    await page.type('Name', 'a'.repeat(70))
    expect(page.value('Name'), 'and no more').toHaveLength(60)
    await page.type('Name', 'Ada')
    await page.tap('Done')

    await page.tap('Trainings a week')
    expect(page.sheet()).toContain('0 1 + 30 kcal a day 2 + 60 kcal a day 3 + 90 kcal a day')
    await page.tap('3')
    await page.tap('Normal day')
    expect(page.sheet()).toContain('Mostly in bed × 1.3 ~1,850 kcal Mostly sitting × 1.5 ~2,130 kcal')
    expect(page.isOn(/^Mostly sitting/)).toBe(true)
    await page.tap('Set by hand')
    await page.type('Set by hand', '1.33')
    expect(page.sheet(), 'in steps of 0.05').toContain('Set by hand × 1.35')
    await page.tap('Done')
    expect(page.row('Normal day')).toBe('Set by hand')
    await page.tap('Trainings a week')
    expect(page.sheet(), 'a factor by hand holds the training').not.toContain('kcal')
    await page.tap('Close')
    await page.tap('Calculate as')
    await page.tap('Male')
    expect(page.text(), 'a man is asked for no pregnancy').not.toContain('Pregnancy')
    const { item } = await app.ask(profile.get, {})
    expect(item).toMatchObject({ heightCm: 170, displayName: 'Ada', trainingDays: 3, sex: 'male' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the new target when a fact changes it, and takes both back with a tap', async ({ app, page }) => {
    await planned(app)
    const before = { energy: 1610, protein: 90, carbohydrate: 190, fat: 55 }
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: before, source: 'plan' } })
    await page.open('/settings/body')
    await page.tap('Height')
    await page.type('Height', '180')
    await page.tap('Done')
    expect(page.text()).toContain('1,770 kcal a day Your new target Undo')
    await page.tap('Undo')
    expect(page.row('Height')).toBe('165 cm')
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base).toMatchObject(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a target of their own as it is, and offers the other beside it', async ({ app, page }) => {
    await planned(app)
    const own = { energy: 1500, protein: 100, carbohydrate: 150, fat: 50 }
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: own, source: 'manual' } })
    await page.open('/settings/body')
    await page.tap('Height')
    await page.type('Height', '180')
    await page.tap('Done')
    expect(page.text()).toContain('Your own target stays Use 1,770 kcal')
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base).toMatchObject(own)
    await page.tap('Use 1,770 kcal')
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base).toMatchObject({ energy: 1770 })
    await page.open('/settings/plan')
    expect(page.text(), 'the plan gives the same').toContain('Every day Energy 1,770 kcal')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the other settings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('weighs and measures from the page of the body', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/body')
    expect(page.row('Weight')).toBe('70.0 kg')
    await page.tap('Weight')
    await page.type('Weight', '69')
    await page.tap('Save')
    expect(page.row('Weight')).toBe('69.0 kg')
    await page.tap('Body fat')
    await page.type('Body fat', '31')
    await page.tap('Save')
    expect(page.row('Body fat'), 'no guess any more').toBe('31 %')
    await page.tap('Measured at rest')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Measured at rest')
    await page.type('Measured at rest', '1500')
    await page.tap('Done')
    expect(page.row('Measured at rest')).toBe('1,500 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('change what the person sees at once', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/general')
    await page.tap('Week starts on')
    expect(page.text()).toContain('Monday Saturday Sunday')
    await page.tap('Sunday')
    await page.tap('Day starts at')
    expect(page.sheet()).toContain('Midnight 01:00 02:00 03:00 04:00 05:00 06:00')
    await page.tap('04:00')
    await page.tap('Energy')
    await page.tap('kJ')
    await page.tap('Units')
    await page.tap(/lb/)
    await page.tap('Language')
    await page.tap('Français')
    expect(page.text()).toContain('Énergie kJ')
    const { item } = await app.ask(profile.get, {})
    expect(item).toMatchObject({
      locale: 'fr',
      energyUnit: 'kj',
      unitSystem: 'imperial',
      settings: { weekStart: 'sunday', dayStartHour: 4 },
    })

    await page.open('/settings/food')
    await page.tap('Petit verre')
    expect(page.sheet()).toBe('Petit verre Automatique Personnalisé 8 fl oz Terminé')
    await page.tap('Personnalisé')
    await page.tap('+ Petit verre')
    expect(page.value('Petit verre'), 'in whole ounces').toBe('9')
    await page.type('Petit verre', '12')
    await page.tap('Terminé')
    expect(page.row('Petit verre')).toBe('12 fl oz')
    expect((await app.ask(profile.get, {})).item.settings.glassSmall).toBeCloseTo(355, 0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep the allergens that are switched on', async ({ app, page }) => {
    await newcomer(app, { settings: { allergens: ['milk'] } })
    await page.open('/settings/allergens')
    expect(page.isOn('Milk')).toBe(true)
    await page.tap('Gluten')
    await page.tap('Milk')
    expect((await app.ask(profile.get, {})).item.settings.allergens).toEqual(['gluten'])
    page.wantsMotion()
    await page.tap('Back')
    expect(page.row('Allergens'), 'it was opened directly, so back is the page it belongs to').toBe('1')
    expect(document.querySelector('[data-turn]')?.getAttribute('data-turn'), 'and slides in as one').toBe('pop')
    await page.tap('Back')
    expect(document.location.pathname).toBe('/you')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('show a colour the moment it is chosen, and keep it', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/look')
    expect(page.text()).toContain('Appearance Yellow Theme System')
    await page.tap('Turquoise')
    expect(page.text()).toContain('Appearance Turquoise Theme System')
    expect(page.isOn('Turquoise')).toBe(true)
    expect((await app.ask(profile.get, {})).item.settings.accent).toBe('turquoise')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring the foods of a country when its table is switched on', async ({ app, page }) => {
    await newcomer(app)
    installed({ bls: ['1', [plain('1', 'Spätzle', 150, { source: 'bls' })]] })
    const found = async (): Promise<string[]> =>
      (await app.ask(foods.list, { query: { q: 'spätzle' } })).items.map(({ name }) => name)
    await page.open('/settings/sources')
    expect(page.text()).toContain('Food databases Open Food Facts Food tables United States France')
    expect(page.isOn('Germany')).toBe(false)
    await page.tap('Germany')
    expect(page.isOn('Germany')).toBe(true)
    expect(await found()).toEqual(['Spätzle'])
    await page.tap('Germany')
    expect(await found(), 'switched off again').toEqual([])
    await page.tap('Open Food Facts')
    expect(page.isOn('Open Food Facts')).toBe(false)
    expect((await app.ask(profile.get, {})).item.settings.foodSources).toEqual({ bls: false, off: false })
    await page.tap('Back')
    expect(page.row('Food databases'), 'one less than at the start').toBe('3')
    network({ 'catalogue.json': { body: { norway: '1' } }, '.bundle': () => new Response(null, { status: 404 }) })
    await page.tap('Food databases')
    await page.tap('Norway')
    expect(page.isOn('Norway'), 'a table that does not come stays off').toBe(false)
  })
})
