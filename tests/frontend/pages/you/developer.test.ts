import { describe, expect } from 'vitest'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('told', ({ page: _page }) => {
  const phone = stubPhone('Log')
  const panel = (): string => document.querySelector('section[aria-label="Log panel"]')?.textContent ?? ''
  const tear = (lines: string): void => phone.feels({ lines })
  const tell = (second: number, more: object): void =>
    tear(`${JSON.stringify({ at: `2026-12-28T07:00:0${second}.250Z`, from: 'android', ...more })}\n`)
  const scroll = (up: number): void => {
    const list = document.querySelector('section[aria-label="Log panel"] > div')
    Object.assign(list ?? {}, { scrollTop: -up })
    list?.dispatchEvent(new Event('scroll'))
  }
  const high = (): string => document.documentElement.style.getPropertyValue('--log')
  return { high, methods: phone.methods, panel, scroll, tear, tell }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the log panel', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is switched on under You, lies under every page and shows each line as it comes', async ({ app, page, told }) => {
    await newcomer(app)
    await page.open('/you')
    await page.tap('Developer')
    await page.tap('Log panel')
    await expect.poll(told.methods, { message: 'it asks to hear each line' }).toContain('follow')
    told.tell(1, { what: 'place', name: 'gps', lat: 10.5 })
    told.tell(2, { what: 'engine', name: 'GET /one', id: 'a.1.1', now: 'asked' })
    told.tell(3, { what: 'place', name: 'network', lat: 10.6 })
    await expect.poll(told.panel).toBe('placenetwork08:00:03engineGET /one08:00:02placegps08:00:01')
    told.tell(4, { what: 'answer', name: 'GET /one', id: 'a.1.1', now: 'failed', failed: { said: 'no room' } })
    await page.tap(/GET .one/)
    await expect
      .poll(told.panel, { message: 'the answer joins the line that asked, and all of it can be read' })
      .toBe(
        'placenetwork08:00:03engineGET /one08:00:02at: 2026-12-28T07:00:02.250Zfrom: androidwhat: enginename: GET /oneid: a.1.1now: failedfailed {1}said: no roomplacegps08:00:01',
      )
    await page.pull('Height of the logs', 300)
    expect(told.high(), 'the bar lies on it').toBe('61px')
    await page.open('/progress')
    told.tear('{"at":"2026-12')
    await expect.poll(told.panel, { message: 'a line torn by the end of the app' }).toMatch(/^\{"at":"2026-12/)
    await page.open('/settings/developer')
    await page.tap('Log panel')
    expect(told.panel()).toBe('')
    expect(told.methods()).toContain('followNoMore')
    expect(told.high()).toBe('0px')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the newest line, stops on the way up, and follows again at the end or when closed', async ({
    app,
    page,
    told,
  }) => {
    await newcomer(app)
    await page.open('/settings/developer')
    await page.tap('Log panel')
    await expect.poll(told.methods).toContain('follow')
    await page.pull('Height of the logs', -200)
    expect(told.high(), 'as high as it was let go').toBe('261px')
    told.tell(1, { what: 'app', name: 'one' })
    await expect.poll(told.panel).toMatch(/^appone/)
    told.scroll(8)
    told.tell(2, { what: 'app', name: 'two' })
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(told.panel(), 'a little up, and nothing moves').toMatch(/^appone/)
    told.scroll(300)
    told.scroll(20)
    await expect.poll(told.panel, { message: 'down again, if only nearly' }).toMatch(/^apptwo/)
    told.tell(3, { what: 'app', name: 'three' })
    await expect.poll(told.panel).toMatch(/^appthree/)
    told.scroll(300)
    told.tell(4, { what: 'app', name: 'four' })
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(told.panel()).toMatch(/^appthree/)
    await page.pull('Height of the logs', 300)
    expect(told.high()).toBe('61px')
    await expect.poll(told.panel, { message: 'closed while far up' }).toMatch(/^appfour/)
    await page.pull('Height of the logs', -40)
    expect(told.high(), 'nothing opens it further').toBe('101px')
    told.tell(5, { what: 'app', name: 'five' })
    await expect.poll(told.panel, { message: 'and open again' }).toMatch(/^appfive/)
    expect(page.has('Follow the logs'), 'nothing to press while it follows').toBe(false)
    told.scroll(300)
    told.tell(6, { what: 'app', name: 'six' })
    await expect.poll(() => page.has('Follow the logs')).toBe(true)
    await page.tap('Follow the logs')
    await expect.poll(told.panel, { message: 'one tap from far up' }).toMatch(/^appsix/)
    await expect.poll(() => page.has('Follow the logs'), { message: 'gone once it is pressed' }).toBe(false)
    told.tell(7, { what: 'app', name: 'seven' })
    await expect.poll(told.panel).toMatch(/^appseven/)
  })
})
