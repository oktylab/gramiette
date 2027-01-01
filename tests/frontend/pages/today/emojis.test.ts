import { describe, expect } from 'vitest'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { noRoomLeft } from '../../../plugins/phoneTrouble'
import { EmojiFilms } from '../../../plugins/stubs/emojiFilms'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('films', async ({ app, page }) => {
  await planned(app)
  network({ openfoodfacts: 'offline', '.film.svg': {} })
  await app.stored(plain('apple', 'Apple', 52, { icon: 'apple' }))
  await app.stored(plain('egg', 'Egg', 140, { icon: 'egg' }))
  page.wantsMotion()
  return new EmojiFilms()
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an emoji that moves', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers in the notice what was logged, once, and only the last of several', async ({ page, films }) => {
    await page.open('/add?meal=lunch&q=apple')
    expect(films.waiting, 'a page that opens and a list stand still').toBe(0)
    await page.tap('Add Apple')
    expect(page.text()).toContain('Apple Added to Lunch Undo')
    expect(films.notice()).toEqual(['/emoji/apple.svg'])
    expect(await films.begins()).toEqual(['apple'])
    expect(await films.ends()).toEqual([])
    expect(films.waiting, 'and nothing of it is left').toBe(0)

    await page.open('/add?meal=lunch&q=egg')
    await page.tap('Egg')
    expect(await films.begins(), 'the head of what was opened').toEqual(['egg'])
    await page.tap('Back')
    expect([films.moving(), films.waiting]).toEqual([[], 0])
    await page.tap('Add Egg')
    await page.tap('Add a drink')
    await page.tap('Glass, 250 ml')
    expect(await films.begins(), 'and not the egg').toEqual(['water'])
    await page.tap('Undo')
    expect([films.moving(), films.waiting], 'it goes with its notice').toEqual([[], 0])

    await page.tap('Add a drink')
    await page.tap('Glass, 250 ml')
    expect(await films.failsToLoad(), 'a film that does not come leaves the still').toEqual([])
    expect([films.notice(), films.waiting]).toEqual([['/emoji/water.svg'], 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays away from what was refused, from a photo and from a notice about no food', async ({ app, page, films }) => {
    const photo = 'https://images.openfoodfacts.org/images/products/1/front.400.jpg'
    await app.stored(plain('toast', 'Toast', 260, { icon: 'bread', imageUrl: photo }))
    await page.open('/add?meal=lunch&q=toast')
    await page.tap('Add Toast')
    expect(page.text()).toContain('Toast Added to Lunch Undo')
    expect(films.notice().at(-1), 'the photo says it better').toContain('/images/products/1/front.200.jpg')
    expect(films.waiting).toBe(0)

    await page.tap('Add a drink')
    await page.tap('Glass, 250 ml')
    expect(await films.begins()).toEqual(['water'])
    await page.tap('Toast')
    await page.tap('More')
    await page.tap('Delete')
    expect(page.text()).toContain('Toast Deleted Undo')
    expect([films.notice(), films.moving(), films.waiting], 'the next notice ends the film').toEqual([[], [], 0])

    await page.open('/add?meal=lunch&q=apple')
    await noRoomLeft()
    page.mayBeRefused()
    await page.tap('Add Apple')
    expect(page.text()).not.toContain('Added to Lunch')
    expect(await linesOf(app)).toEqual(['drinks: Water 250 ml, 0'])
    expect(films.waiting).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers the picture that was chosen for a food, where it now stands', async ({ page, films }) => {
    await page.open('/add?meal=lunch')
    await page.tap('Quick entry')
    await page.tap('Picture')
    expect(films.waiting, 'nothing is chosen yet').toBe(0)
    await page.tap('pear')
    expect(await films.begins(), 'where it was tapped').toEqual(['pear'])
    await page.tap('kiwi')
    expect(await films.begins(), 'and no longer the pear').toEqual(['kiwi'])
    await page.tap('Use this picture')
    expect(await films.begins(), 'and where it now stands').toEqual(['kiwi'])
    await page.tap('Back')
    expect([films.moving(), films.waiting]).toEqual([[], 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers a weight that was saved, and is over for whoever leaves and comes back', async ({ page, films }) => {
    await page.open('/')
    await page.tap('Log weight')
    await page.type('Weight', '69.4')
    await page.tap('Save')
    expect(page.text()).toContain('Weight 69.4 kg')
    expect(await films.begins()).toEqual(['scales'])
    await page.open('/progress')
    expect([films.moving(), films.waiting]).toEqual([[], 0])
    await page.open('/')
    expect([films.moving(), films.waiting]).toEqual([[], 0])

    await page.tap('Log weight')
    await page.type('Weight', '69.2')
    await noRoomLeft()
    page.mayBeRefused()
    await page.tap('Save')
    expect(films.waiting, 'it was not saved').toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers every choice that has a picture, once it is chosen', async ({ page, films }) => {
    await page.open('/')
    await page.tap('About this day')
    await page.tap('Travel')
    expect(await films.begins()).toEqual(['plane'])
    await page.tap('Travel')
    expect(await films.ends(), 'taking it back plays nothing').toEqual([])
    expect(films.waiting).toBe(0)

    await page.open('/add')
    await page.tap('Drink')
    expect(page.isOn('Water'), 'the usual one is chosen').toBe(true)
    expect(films.waiting).toBe(0)
    await page.tap('Coffee')
    expect(await films.begins()).toEqual(['coffee'])
    await page.tap('Energy drink')
    expect(await films.begins()).toEqual(['energy'])
    await page.tap('Back')
    expect([films.moving(), films.waiting]).toEqual([[], 0])

    await page.open('/settings/body')
    await page.tap('Normal day')
    await page.tap(/^Heavy physical work/)
    expect(await films.begins()).toEqual(['hammer'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers in the setup, and is over with its question', async ({ page, films }) => {
    await page.open('/welcome')
    await page.tap('Start')
    expect([films.moving(), films.waiting]).toEqual([[], 0])
    await page.tap('Male')
    expect(await films.begins()).toEqual(['man'])
    await page.tap('Continue')
    expect([films.moving(), films.waiting]).toEqual([[], 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands still for whoever asks for less motion in the app', async ({ page, films }) => {
    await page.open('/settings/look')
    await page.tap('Less motion')
    await page.open('/')
    await page.tap('Add a drink')
    await page.tap('Glass, 250 ml')
    expect(films.notice()).toEqual(['/emoji/water.svg'])
    await page.tap('Log weight')
    await page.type('Weight', '69.4')
    await page.tap('Save')
    expect(films.waiting).toBe(0)
  })
})
