import { describe, expect } from 'vitest'
import { it } from '../../../plugins/it/recordingPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the way to a start', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for the place and the steps, then for the map, and only then starts', async ({
    page,
    phone,
    walker,
    hasMap,
  }) => {
    Object.assign(phone, { allowed: 'unasked', steps: 'unasked' })
    const asked = (): string[] =>
      phone.phone.calls
        .filter(({ method }) => method === 'ask')
        .map(({ options }) => String(Reflect.get(options, 'of')))
    await page.open('/activity')
    expect([page.isOn('Location'), page.isOn('Steps'), page.has('Start')]).toEqual([false, false, false])
    await page.tap('Location')
    expect(asked()).toEqual(['place'])
    expect(phone.phone.methods()).toContain('turnOn')
    await walker.isThere()
    expect([page.isOn('Location'), page.isOn('Steps'), page.has('Start')], 'the other is missing').toEqual([
      true,
      false,
      false,
    ])
    await page.tap('Steps')
    expect(asked()).toEqual(['place', 'steps'])
    expect([page.has('Location'), page.has('Steps'), page.has('Start')], 'but there is no map').toEqual([
      false,
      false,
      false,
    ])
    await expect.poll(() => page.has('Download map, Paris'), { message: 'the pin on the map' }).toBe(true)
    await page.tap('Download map')
    expect(page.sheet()).toMatch(/^Paris .*Streets .*Houses .*Hills/)
    await page.tap('Close')

    hasMap()
    await page.open('/')
    await page.open('/activity')
    await page.tap('Start')
    expect(page.text()).toMatch(/Finding you .*Time 0:00 .*Pause/)
    const told = phone.phone.calls.find(({ method }) => method === 'start')
    expect(told?.options, 'the bar of the phone speaks as the app does').toMatchObject({
      title: 'Recording',
      pause: 'Pause',
      resume: 'Resume',
      paused: 'Paused',
      language: 'en',
      unit: 'km',
      unitM: 1000,
      seconds: 0,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leads whoever refused to the settings of the phone, and looks again on the way back', async ({
    page,
    phone,
    withMap,
  }) => {
    Object.assign(phone, { allowed: 'no', steps: 'no' })
    await page.open('/activity')
    for (const [times, name] of ['Location', 'Steps'].entries()) {
      await page.tap(name)
      expect(
        phone.phone.methods().filter((method) => method === 'openSettings'),
        name,
      ).toHaveLength(times + 1)
    }
    Object.assign(phone, { allowed: 'yes', steps: 'yes' })
    document.dispatchEvent(new Event('visibilitychange'))
    await expect.poll(() => phone.phone.methods()).toContain('turnOn')
    phone.notice({ isOff: false, lat: 48.85, lon: 2.35, acc: 5 })
    await withMap()
    expect([page.has('Location'), page.has('Steps')]).toEqual([false, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for no steps where the phone cannot count them', async ({ page, phone, walker, hasMap }) => {
    hasMap()
    phone.steps = 'absent'
    await page.open('/activity')
    await walker.isThere()
    expect([page.has('Steps'), page.has('Start')]).toEqual([false, true])
  })
})
