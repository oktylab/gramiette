import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recipes } from '@/contracts/recipes'
import { translator } from '@/i18n'
import { answers } from '@/page/api/answers'
import { makeChange } from '@/page/api/useChange'
import { toasts } from '@/page/app/toasts'

const t = translator('en')

describe('a change made at once', () => {
  const outdate = vi.spyOn(answers, 'outdate').mockImplementation(() => undefined)
  const shown = (): string | undefined => toasts.now()?.text

  beforeEach(() => {
    vi.useFakeTimers()
    outdate.mockClear()
  })
  afterEach(() => {
    toasts.remove()
    vi.useRealTimers()
  })

  it('says so, and what was worked out from it is asked for again', async () => {
    expect(await makeChange({ changed: recipes, work: () => Promise.resolve(), done: 'Deleted' }, t)).toBe(true)
    expect(shown()).toBe('Deleted')
    expect(outdate).toHaveBeenCalledOnce()
  })

  it('says nothing where the screen shows it', async () => {
    await makeChange({ changed: recipes, work: () => Promise.resolve() }, t)
    expect(shown()).toBeUndefined()
  })

  it('offers no way back when there is none', async () => {
    await makeChange({ changed: recipes, work: () => Promise.resolve(), done: 'Deleted' }, t)
    expect(toasts.now()?.action).toBeUndefined()
  })

  it('takes it back with what the change answered', async () => {
    const undo = vi.fn(() => Promise.resolve())
    const work = (): Promise<string> => Promise.resolve('what it was')
    await makeChange({ changed: recipes, work, done: 'Deleted', about: 'Oats', undo }, t)
    expect(toasts.now()).toMatchObject({ about: 'Oats', action: { label: 'Undo' } })
    toasts.now()?.action?.run()
    await vi.waitFor(() => expect(outdate).toHaveBeenCalledTimes(2))
    expect(undo).toHaveBeenCalledWith('what it was')
  })

  it('says what went wrong, and answers that it did not work', async () => {
    const work = (): Promise<never> => Promise.reject(new Error('no'))
    expect(await makeChange({ changed: recipes, work, done: 'Deleted' }, t)).toBe(false)
    expect(toasts.now()?.bad).toBe(true)
    expect(outdate).not.toHaveBeenCalled()
  })
})
