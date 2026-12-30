import { afterEach, describe, expect, vi } from 'vitest'
import { foods } from '@/contracts/foods'
import { pathTo } from '@/core/endpoint'
import { translator } from '@/i18n'
import { answers } from '@/page/api/cache/answers'
import { ask } from '@/page/api/ask'
import { makeChange } from '@/page/api/makeChange'
import { toasts } from '@/page/app/toasts'
import { it as base } from '../../plugins/it'
import { pageOnEngine } from '../../plugins/pageOnEngine'

/**
 * `t`; `soup`: the id of a food of the person, whose foods are on the screen; `onScreen()`: the names it shows, once
 * nothing is asked any more; `remove()`: deletes the soup and answers its id
 */
const it = base
  .extend('t', () => translator('en'))
  .extend('soup', async ({ app }, { onCleanup }) => {
    pageOnEngine()
    const body = { name: 'Soup', basisUnit: 'g' as const, nutrients: { energy: 40 }, servings: [] }
    const { food } = await app.ask(foods.save, { body })
    onCleanup(answers.show(pathTo(foods.own, {})))
    await answers.reload(pathTo(foods.own, {}))
    return food.id
  })
  .extend('onScreen', () => async (): Promise<string[]> => {
    await answers.arrived()
    const { items } = foods.own.answer.parse(answers.get(pathTo(foods.own, {})).data)
    return items.map(({ name }) => name)
  })
  .extend('remove', ({ soup }) => async (): Promise<string> => {
    await ask(foods.remove, { params: { id: soup } })
    return soup
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('makeChange, a change made at once', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  afterEach(() => toasts.remove())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so, and the screen shows what became of it', async ({ t, remove, onScreen }) => {
    expect(await onScreen()).toEqual(['Soup'])
    expect(await makeChange({ changed: foods, work: remove, done: 'Deleted' }, t)).toBe(true)
    expect(toasts.now()).toMatchObject({ text: 'Deleted' })
    expect(await onScreen()).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing where the screen shows it', async ({ t, remove }) => {
    await makeChange({ changed: foods, work: remove }, t)
    expect(toasts.now()).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers no way back when there is none', async ({ t, remove }) => {
    await makeChange({ changed: foods, work: remove, done: 'Deleted' }, t)
    expect(toasts.now()?.action).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes it back with what the change answered', async ({ t, remove, onScreen }) => {
    const undo = (id: string): Promise<unknown> => ask(foods.restore, { params: { id } })
    await makeChange({ changed: foods, work: remove, done: 'Deleted', about: 'Soup', undo }, t)
    expect(toasts.now()).toMatchObject({ about: 'Soup', action: { label: 'Undo' } })
    expect(await onScreen()).toEqual([])
    toasts.now()?.action?.run()
    await vi.waitFor(async () => expect(await onScreen()).toEqual(['Soup']))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what went wrong, and answers that it did not work', async ({ t, soup: _soup, onScreen }) => {
    const work = (): Promise<never> => Promise.reject(new Error('no'))
    expect(await makeChange({ changed: foods, work, done: 'Deleted' }, t)).toBe(false)
    expect(toasts.now()).toMatchObject({ bad: true })
    expect(await onScreen()).toEqual(['Soup'])
  })
})
