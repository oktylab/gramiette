import { describe, expect } from 'vitest'
import { z } from 'zod'
import { TODAY } from '../../../plugins/clock'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { stubElement } from '../../../plugins/stubs/elements'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('phone', ({ page: _page }) => {
  stubElement(HTMLElement, 'clientWidth', { value: 400 })
  const phone = stubPhone('Log', 'Files')
  const eight = Date.parse(`${TODAY}T07:00:00Z`)
  let pieces = Array.from({ length: 10 }, (_, i) => ({
    at: eight + i * 600_000,
    bytes: i === 9 ? 600_000 : 100_000,
    written: i < 5 ? 900_000 : 600_000,
    packed: i < 5 ? 900_000 : i === 5 ? 300_000 : 0,
  }))
  phone.answers(({ method }) => {
    if (method === 'remove') pieces = pieces.slice(0, 2)
    if (method === 'make') return { bytes: 1_234_000 }
    return method === 'pieces' ? { pieces } : {}
  })
  const Span = z.object({ from: z.number(), to: z.number() })
  return {
    toldTo: (wanted: string) =>
      phone.calls
        .filter(({ method }) => method === wanted)
        .map(({ options }) => {
          const { from, to } = Span.parse(options)
          return [new Date(from).toISOString(), new Date(to).toISOString()]
        }),
    calls: phone.calls,
    methods: phone.methods,
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the logs of this phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are exported from any minute to any minute, and say how large they are', async ({ app, page, phone }) => {
    await newcomer(app)
    await page.open('/settings/data')
    expect(page.row('Logs')).toBe('1.5 MB')
    await page.tap('Logs')
    expect(page.sheet()).toBe(
      'Logs With your meals, your weight and your places 28 Dec 08:00 28 Dec 09:40 1.5 MB Delete Export',
    )
    const inks = (): (string | undefined)[] => {
      const all = [...document.querySelectorAll('[role=dialog] rect')].map((bar) => bar.getAttribute('fill') ?? '')
      return all.filter((_, i) => i % 5 === 2).map((ink) => /--color-([\w-]+)/.exec(ink)?.[1])
    }
    const [packed, open] = [Array<string>(5).fill('packed'), Array<string>(5).fill('label')]
    expect(inks(), 'what is compressed has a colour, and where a part is not it has none').toEqual([...packed, ...open])
    await page.swipe('Start', 3 * 40)
    expect(inks(), 'what is not chosen is grey').toEqual(['card-3', 'card-3', 'card-3', 'packed', 'packed', ...open])
    expect(page.sheet()).toContain('28 Dec 08:30 28 Dec 09:40 1.2 MB of 1.5 MB')
    await page.swipe('Start', 12)
    expect(page.sheet(), 'between two bars too').toContain('28 Dec 08:33 28 Dec 09:40 ~1.2 MB of 1.5 MB')
    await page.tap('End, 09:40')
    for (let minute = 0; minute < 13; minute += 1) await page.tap('− Minute')
    await page.tap('Done')
    expect(page.sheet()).toContain('28 Dec 08:33 28 Dec 09:27 ~540 KB of 1.5 MB')

    await page.tap('Export')
    await expect.poll(page.sheet, { timeout: 3000 }).toBe('Logs gramiette-logs-2026-12-28.jsonl.gz 1.2 MB Share Save')
    expect(phone.toldTo('make')).toEqual([['2026-12-28T07:33:00.000Z', '2026-12-28T08:27:00.000Z']])
    await page.tap('Share')
    expect(phone.calls.at(-1)).toMatchObject({
      plugin: 'Files',
      method: 'share',
      options: { name: 'gramiette-logs-2026-12-28.jsonl.gz', mime: 'application/gzip' },
    })
    await page.tap('Back')
    expect(page.sheet(), 'the chosen time is there again').toContain('28 Dec 08:33 28 Dec 09:27')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of a chosen time are deleted once that is sure', async ({ app, page, phone }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Logs')
    await page.swipe('Start', 2 * 40)
    await page.tap('Delete')
    expect(page.text()).toContain('Delete 1.3 MB of logs? 28 Dec 08:20 to 28 Dec 09:40 Delete Cancel')
    await page.tap('Cancel')
    expect(phone.toldTo('remove')).toEqual([])
    await page.tap('Delete')
    await page.tap('Delete')
    expect(phone.toldTo('remove')).toEqual([['2026-12-28T07:20:00.000Z', '2026-12-28T08:40:00.000Z']])
    await expect.poll(page.sheet).toContain('28 Dec 08:00 28 Dec 08:20 200 KB Delete Export')
    await page.tap('Close')
    expect(page.row('Logs')).toBe('200 KB')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go with everything else that is erased', async ({ app, page, phone }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Erase everything')
    await page.type('Type ERASE', 'erase')
    await page.tap('Erase everything')
    expect(phone.methods()).toContain('forget')
  })
})
