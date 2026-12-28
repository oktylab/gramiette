import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Taps } from '@/page/api/Taps'

describe('taps that are saved behind the screen', () => {
  let made: string[]
  let finish: (() => void)[]
  let reload: (() => void)[]
  let taps: Taps
  const onRest = vi.fn()

  beforeEach(() => {
    made = []
    finish = []
    reload = []
    onRest.mockClear()
    taps = new Taps({ arrived: () => new Promise((resolve) => reload.push(resolve)), onRest })
  })

  const save = (name: string) => (): Promise<void> => {
    made.push(name)
    return new Promise((resolve) => finish.push(resolve))
  }

  async function done(steps: (() => void)[], which: number): Promise<void> {
    steps[which]?.()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  it('saves one after the other, and of the same thing only the last that waits', async () => {
    taps.add('tags', save('salty'))
    taps.add('tags', save('salty, sick'))
    taps.add('status', save('fast day'))
    taps.add('tags', save('salty, sick, travel'))
    expect(made).toEqual(['salty'])

    await done(finish, 0)
    expect(made).toEqual(['salty', 'fast day'])
    await done(finish, 1)
    expect(made).toEqual(['salty', 'fast day', 'salty, sick, travel'])
  })

  it('goes back to what is stored only when the screen has it', async () => {
    taps.add('tags', save('salty'))
    await done(finish, 0)
    expect(onRest).not.toHaveBeenCalled()
    await done(reload, 0)
    expect(onRest).toHaveBeenCalledOnce()
  })

  it('saves a tap at once that comes while the screen reloads, and keeps showing it', async () => {
    taps.add('tags', save('salty'))
    await done(finish, 0)
    taps.add('tags', save('none'))
    expect(made).toEqual(['salty', 'none'])

    await done(reload, 0)
    expect(onRest).not.toHaveBeenCalled()
    await done(finish, 1)
    await done(reload, 1)
    expect(onRest).toHaveBeenCalledOnce()
  })
})
