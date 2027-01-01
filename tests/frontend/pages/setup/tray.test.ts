import { describe, expect, vi } from 'vitest'
import { it as base } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('tray', ({ page: _page }) => (): string => {
    const tray = document.querySelector<HTMLElement>('[data-tray]')
    if (!tray) throw new Error('there is no tray')
    return tray.style.transform
  })
  .extend(
    'rightSide',
    ({ tray }) =>
      (): number =>
        -Number(tray().split(',').at(-5)),
  )
  .extend('holds', ({ page: _page }) => async (gamma: number): Promise<void> => {
    for (let reading = 0; reading < 30; reading++) {
      window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta: 40, gamma }))
      await new Promise((resolve) => void setTimeout(resolve, 5))
    }
  })
  .extend('touches', ({ page: _page }) => (clientX: number, clientY: number): void => {
    const world = document.querySelector('[data-tray]')?.parentElement
    for (const type of ['pointerdown', 'pointerup'])
      world?.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerId: 1, bubbles: true }))
  })
  .extend(
    'moving',
    ({ page: _page }) =>
      (): (string | undefined)[] =>
        [...document.querySelectorAll<HTMLElement>('[data-food][data-moves]')].map(({ dataset }) => dataset.food),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the tray of the first page', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the phone, answers a touch, and stands still as soon as nobody sees it', async ({
    page,
    holds,
    rightSide,
    touches,
    moving,
    tray,
  }) => {
    network({ '.film.svg': { body: '<svg><style></style></svg>', type: 'image/svg+xml' } })
    page.wantsMotion()
    await page.open('/welcome')
    await vi.waitFor(() => expect(rightSide(), 'it is alive').not.toBe(0))
    await holds(0)
    await holds(25)
    await vi.waitFor(() => expect(rightSide(), 'the right side goes down').toBeLessThan(-0.05))
    await holds(-25)
    await vi.waitFor(() => expect(rightSide(), 'and up').toBeGreaterThan(0.05))
    touches(184, 45)
    await vi.waitFor(() => expect(moving()).toContain('yoghurt'))

    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
    const stands = tray()
    await holds(25)
    expect([moving(), tray(), frames.mock.calls.length], 'behind another app').toEqual([[], stands, 0])
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(tray(), 'it is back').not.toBe(stands))

    await page.tap('Start')
    frames.mockClear()
    await holds(-25)
    expect(frames, 'the next step is open').not.toHaveBeenCalled()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands still for whoever wants less motion', async ({ page, holds, touches, tray, moving }) => {
    await page.open('/welcome')
    const stands = tray()
    await holds(0)
    await holds(25)
    touches(184, 45)
    expect([tray(), moving()]).toEqual([stands, []])
    expect(document.querySelectorAll('[data-food] img')).toHaveLength(8)
  })
})
