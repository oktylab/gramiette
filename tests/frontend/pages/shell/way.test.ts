import { describe, expect, vi } from 'vitest'
import { recipes } from '@/shared/schemas/foods/recipes'
import { record } from '../../../plugins/builders/foods'
import { newcomer } from '../../../plugins/builders/planned'
import { it as onPhone } from '../../../plugins/it/phonePages'
import { answersLate } from '../../../plugins/slowEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = onPhone.extend('titles', ({ page: _page }) => {
  const titles = [document.title]
  const note = (): void => void (titles.at(-1) !== document.title && titles.push(document.title))
  new MutationObserver(note).observe(document.head, { childList: true, subtree: true, characterData: true })
  return titles
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the way through the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leads over the tabs, says where one is, and finds each tab as far down as it was left', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/')
    window.scrollTo(0, 120)
    await page.tap('Progress')
    expect(page.isOn('Progress')).toBe(true)
    expect(document.title).toBe('Progress · Gramiette')
    expect(window.scrollY, 'a page begins at its top').toBe(0)
    await page.tap('You')
    window.scrollTo(0, 80)
    await page.tap('About me')
    expect(document.title).toBe('About me · Gramiette')
    expect(window.scrollY).toBe(0)
    await page.tap('Today')
    expect(document.title, 'also of a tab that was there before').toBe('Today · Gramiette')
    expect(window.scrollY).toBe(120)
    await page.tap('Today')
    expect(window.scrollY, 'the tab one is on leads to its top').toBe(0)
    await page.open('/nothing')
    expect(document.title).toBe('This page does not exist · Gramiette')
    expect(page.text()).toContain('This page does not exist Maybe an old link. Back to today? Go to Today')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits for no copy of the page between two tabs, only on the way deeper', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/')
    const copy = vi.spyOn(document, 'importNode')
    const copied = (): unknown[] => copy.mock.calls.map(([node]) => node instanceof HTMLElement && node.dataset.path)
    await page.tap('Progress')
    await page.tap('You')
    expect(copied()).toEqual([])
    await page.tap('About me')
    expect(copied(), 'to be seen under a finger that goes back').toEqual(['/you'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is called like the page as soon as its name is there, and never like the one before', async ({
    app,
    page,
    titles,
  }) => {
    await newcomer(app)
    const foodId = await app.stored(record({ name: 'Oats', nutrients: { energy: 379 } }))
    const ingredients = [{ foodId, amount: 100, unit: 'g' }]
    const { item } = await app.ask(recipes.add, { body: { name: 'Granola', servings: 2, ingredients } })
    await page.open('/library')
    answersLate(80)
    await page.open(`/recipes/${item.id}`)
    expect(titles.slice(-3)).toEqual(['Foods and recipes · Gramiette', 'Gramiette', 'Granola · Gramiette'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back with the phone: first the sheet, then the page', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    await page.tap('About me')
    await page.tap('Name')
    await page.type('Name', 'Ada')
    expect(document.documentElement.hasAttribute('data-held'), 'the page behind a sheet stands still').toBe(true)
    await page.back()
    expect(page.row('Name'), 'what was typed is kept').toBe('Ada')
    expect(document.documentElement.hasAttribute('data-held')).toBe(false)
    expect(document.title).toBe('About me · Gramiette')
    await page.back()
    expect(document.title, 'the page is called like the person').toBe('Ada · Gramiette')
    await page.tap('Foods and recipes')
    expect(document.title).toBe('Foods and recipes · Gramiette')
    await page.back()
    expect(document.title).toBe('Ada · Gramiette')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back with a finger from the edge of the screen, and only to the side', async ({ app, page }) => {
    const android = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36'
    Object.defineProperty(navigator, 'userAgent', { value: android })
    await newcomer(app)
    await page.open('/you')
    await page.swipeFromEdge(200)
    expect(location.pathname, 'a tab has nothing before it').toBe('/you')
    await page.tap('About me')
    await page.swipeFromEdge(40, 200)
    expect(location.pathname, 'down is no way back').toBe('/settings/body')
    await page.tap('Name')
    await page.swipeFromEdge(200)
    expect(location.pathname, 'a sheet is closed first').toBe('/settings/body')
    await page.tap('Close')
    await page.swipeFromEdge(200)
    expect(location.pathname).toBe('/you')
    expect(document.title).toBe('You · Gramiette')
    await page.tap('About me')
    expect(location.pathname, 'and the next tap counts').toBe('/settings/body')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no bar over the keyboard while a field of the page is typed in', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    const field = document.querySelector('input')
    field?.focus()
    expect(document.activeElement, 'the search of the settings').toBe(field)
    await expect.poll(() => page.has('Progress')).toBe(false)
    field?.blur()
    await expect.poll(() => page.has('Progress')).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('switches a row with a tap on its words, not only on its switch', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/look')
    const words = [...document.querySelectorAll<HTMLElement>('#motion *')].find(
      (one) => !one.children.length && one.innerText,
    )
    const name = words?.innerText ?? ''
    expect(page.isOn(name)).toBe(false)
    words?.click()
    await expect.poll(() => page.isOn(name)).toBe(true)
  })
})
