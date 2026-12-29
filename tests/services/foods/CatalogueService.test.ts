import { describe, expect, vi } from 'vitest'
import { foods } from '@/contracts/foods'
import { profile } from '@/contracts/profile'
import { sources } from '@/contracts/sources'
import { it } from '../../plugins/it/catalogue'
import { eaten, stored } from '../../plugins/person'
import { restarted } from '../../plugins/phoneTrouble'
import { installed, stalled } from '../../plugins/shippedTables'
import { network } from '../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names every source with its licence, and with whether it is asked over the network', async ({ app }) => {
    const { sources: all } = await app.ask(sources.list, {})
    expect(all.map(({ id, live }) => [id, live])).toEqual([
      ['off', true],
      ['usda', false],
      ['ciqual', false],
      ['swiss', false],
      ['bls', false],
      ['norway', false],
      ['sweden', false],
      ['tfda', false],
    ])
    for (const { id, license } of all) expect(license.name, id).not.toBe('')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('update, when it is cut off', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not taken for a finished one: the next start brings the rest, and nothing twice', async ({
    usda,
    update,
    names,
  }) => {
    const many = Array.from({ length: 250 }, (_, i) => `Food ${i}`)
    stalled('usda', usda(...many))
    void update()
    // the app is closed once the first foods are there
    await expect.poll(names, { interval: 5 }).not.toEqual([])
    await restarted()
    expect((await names()).length).toBeLessThan(250)

    const read = installed({ usda: ['1', usda(...many)] })
    await update()
    expect(await names()).toEqual(many.toSorted())
    await update()
    expect(read, 'read again after it was cut off, and not once it was finished').toEqual(['usda.bundle'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes nothing for a file that is missing, says why, and tries it again', async ({
    app,
    usda,
    update,
    names,
  }) => {
    installed({ usda: ['1', usda('Oats')] })
    await update()
    network({ 'catalogue.json': { body: { usda: '2' } }, '.bundle': { status: 404 } })
    expect(await app.refusal(sources.bring, {})).toBe('provider_http')
    expect(await names()).toEqual(['Oats'])

    installed({ usda: ['2', usda('Oats', 'Rice')] })
    await update()
    expect(await names()).toEqual(['Oats', 'Rice'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so when the app cannot be reached for its own files', async ({ app }) => {
    network({ 'catalogue.json': 'offline' })
    expect(await app.refusal(sources.bring, {})).toBe('provider_network')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('update, what it reads and what it drops', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings two tables asked for at once one after the other', async ({ usda, update }) => {
    const read = installed({ usda: ['1', usda('Oats')] })
    await Promise.all([update(), update()])
    expect(read).toEqual(['usda.bundle'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not even read a table that is off, and only the search forgets one switched off again', async ({
    app,
    food,
    update,
    idOf,
  }) => {
    const read = installed({
      usda: ['1', [food('usda', '1', 'Bread, white')]],
      norway: ['1', [food('norway', '1', 'Bread, wholemeal')]],
    })
    const found = async (): Promise<string[]> => {
      const { items } = await app.ask(foods.list, { query: { q: 'bread' } })
      return items.map(({ name }) => name).toSorted()
    }
    await update()
    expect(read).toEqual(['usda.bundle'])

    await app.ask(profile.change, { body: { settings: { foodSources: { norway: true } } } })
    await update()
    expect(await found()).toEqual(['Bread, white', 'Bread, wholemeal'])

    const id = await idOf('Bread, wholemeal')
    await app.ask(profile.change, { body: { settings: { foodSources: { norway: false } } } })
    expect(await found()).toEqual(['Bread, white'])
    expect((await app.ask(foods.get, { params: { id } })).food.name).toBe('Bread, wholemeal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('drops a product of a search after a month when nothing came of it', async ({ food, update, names, idOf }) => {
    installed({})
    const day = 24 * 60 * 60 * 1000
    vi.useFakeTimers({ toFake: ['Date'] })
    await stored(food('off', 'old'), food('off', 'eaten'))
    await eaten(await idOf('eaten'))
    vi.advanceTimersByTime(2 * day)
    await stored(food('off', 'new'))
    vi.advanceTimersByTime(29 * day)
    await update()
    expect(await names()).toEqual(['eaten', 'new'])
  })
})
