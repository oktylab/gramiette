import { describe, expect, it as base } from 'vitest'
import { Taps } from '@/page/api/Taps'

/**
 * `tap(about, name)`: a tap that is to be saved; `saved`: the names that went out; `rests`: how often all was at rest;
 * `finish` and `reload`: what ends each save and each reload, in order; `done(steps, which)` ends one
 */
const it = base
  .extend('saved', (): string[] => [])
  .extend('finish', (): (() => void)[] => [])
  .extend('reload', (): (() => void)[] => [])
  .extend('rests', (): string[] => [])
  .extend(
    'taps',
    ({ reload, rests }) =>
      new Taps({ arrived: () => new Promise((resolve) => reload.push(resolve)), onRest: () => rests.push('rest') }),
  )
  .extend('tap', ({ taps, saved, finish }) => (about: string, name: string): void => {
    taps.add(about, () => {
      saved.push(name)
      return new Promise<void>((resolve) => finish.push(resolve))
    })
  })
  .extend('done', () => async (steps: (() => void)[], which: number): Promise<void> => {
    steps[which]?.()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Taps, saved behind the screen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('saves one after the other, and of the same thing only the last that waits', async ({
    tap,
    saved,
    finish,
    done,
  }) => {
    tap('tags', 'salty')
    tap('tags', 'salty, sick')
    tap('status', 'fast day')
    tap('tags', 'salty, sick, travel')
    expect(saved).toEqual(['salty'])

    await done(finish, 0)
    expect(saved).toEqual(['salty', 'fast day'])
    await done(finish, 1)
    expect(saved).toEqual(['salty', 'fast day', 'salty, sick, travel'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back to what is stored only when the screen has it', async ({ tap, finish, reload, rests, done }) => {
    tap('tags', 'salty')
    await done(finish, 0)
    expect(rests).toEqual([])
    await done(reload, 0)
    expect(rests).toEqual(['rest'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('saves a tap at once that comes while the screen reloads, and keeps showing it', async ({
    tap,
    saved,
    finish,
    reload,
    rests,
    done,
  }) => {
    tap('tags', 'salty')
    await done(finish, 0)
    tap('tags', 'none')
    expect(saved).toEqual(['salty', 'none'])

    await done(reload, 0)
    expect(rests).toEqual([])
    await done(finish, 1)
    await done(reload, 1)
    expect(rests).toEqual(['rest'])
  })
})
