import { describe, expect } from 'vitest'
import { it } from '../../../plugins/it/recordingPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the way to a start', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for the place, then for the map of it, and only then starts', async ({ page, phone, walker, hasMap }) => {
    phone.allowed = 'unasked'
    await page.open('/activity')
    expect([page.has('Turn on location'), page.has('Start')]).toEqual([true, false])
    await page.tap('Turn on location')
    expect(phone.phone.methods()).toEqual(expect.arrayContaining(['ask', 'turnOn']))
    await walker.isThere()
    expect([page.has('Turn on location'), page.has('Start')], 'known, but without a map').toEqual([false, false])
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
  it('leads whoever refused the place to the settings of the phone, and looks again on the way back', async ({
    page,
    phone,
    withMap,
  }) => {
    phone.allowed = 'no'
    await page.open('/activity')
    await page.tap('Turn on location')
    expect(phone.phone.methods()).toContain('openSettings')
    phone.allowed = 'yes'
    document.dispatchEvent(new Event('visibilitychange'))
    await expect.poll(() => phone.phone.methods()).toContain('turnOn')
    phone.notice({ isOff: false, lat: 48.85, lon: 2.35, acc: 5 })
    await withMap()
    expect(page.has('Turn on location')).toBe(false)
  })
})
