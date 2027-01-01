import { describe, expect } from 'vitest'
import { readings } from '@/shared/schemas/body/readings'
import { activities } from '@/shared/schemas/activity/activities'
import { fixesOf } from '../../../plugins/builders/fixes'
import { finishWith, keepLines, stepLines } from '../../../plugins/builders/recording'
import { gpxOf } from '../../../plugins/builders/gpx'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { heldBack } from '../../../plugins/slowEngine'
import { stubElement } from '../../../plugins/stubs/elements'
import { refuse, stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('phone', ({ page: _page }) => {
    stubElement(HTMLElement, 'clientWidth', { value: 400 })
    return stubPhone('Files')
  })
  .extend('given', ({ phone }) => (): string => {
    const from = phone.calls.findLastIndex(({ method }) => method === 'begin')
    const pieces = phone.calls.slice(from).flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
    return pieces.map((piece) => Buffer.from(piece, 'base64').toString()).join('')
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an export', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows that it is made, then asks whether to share or to save it', async ({ app, page, phone }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Export')
    expect(page.sheet()).toBe(
      'Export Everything JSON Activities GPX Diary CSV Weight CSV Measurements CSV Day notes CSV',
    )
    const answers = heldBack()
    const tapped = page.tap('Everything')
    await expect.poll(page.sheet, { interval: 5 }).toBe('Everything Preparing')
    answers.go()
    await tapped
    await expect
      .poll(page.sheet, { timeout: 3000 })
      .toMatch(/^Everything gramiette-export-2026-12-28\.json \d+ KB Share Save$/)
    expect(phone.methods(), 'nothing opens by itself').toEqual(['begin', 'append', 'finish'])

    const told = { name: 'gramiette-export-2026-12-28.json', mime: 'application/json' }
    await page.tap('Share')
    expect(phone.calls.at(-1)).toEqual({ plugin: 'Files', method: 'share', options: told })
    phone.answers(({ method }) => (method === 'save' ? { saved: false } : {}))
    await page.tap('Save')
    expect(phone.calls.at(-1)).toEqual({ plugin: 'Files', method: 'save', options: told })
    expect(page.sheet(), 'no place was chosen').toContain('Share Save')
    phone.answers(() => ({ saved: true }))
    await page.tap('Save')
    expect(page.sheet()).toBe('')
    expect(page.text()).toContain('Saved')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the activities that are picked', async ({ app, page, given }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Import')
    await page.tap('GPX')
    await page.give(new File([gpxOf(10, 11, 12)], 'a.gpx'))
    await page.tap('Import 3')
    await page.tap('Export')
    await page.tap('Activities')
    expect(page.sheet()).toBe(
      'Activities All Morning walk 12 Mar, 5 min 332 m Morning walk 11 Mar, 5 min 332 m Morning walk 10 Mar, 5 min 332 m Export 3',
    )
    await page.tap('Export 3')
    await expect
      .poll(page.sheet, { timeout: 3000 })
      .toMatch(/^Activities gramiette-activities-2026-12-28\.zip \d+ KB Share Save$/)
    await page.tap('Back')
    await page.tap('All')
    await page.tap(/Morning walk 11 Mar/)
    await page.tap('Export 1')
    await expect
      .poll(page.sheet, { timeout: 3000 })
      .toMatch(/^Activities gramiette-2026-03-11-1000-[\da-f]{4}\.gpx \d+ KB Share Save$/)
    expect(given()).toContain('<time>2026-03-11T09:00:00.000Z</time>')
    await page.tap('Back')
    expect(page.sheet(), 'what was picked is there again').toContain('Export 1')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holds the whole activity in its GPX, which brings it back as it was', async ({ app, page, given }) => {
    await newcomer(app)
    const at = (minute: number): string => new Date(Date.UTC(2026, 11, 20, 8, minute)).toISOString()
    const { item: begun } = await app.ask(activities.start, { body: { date: '2026-12-20', at: at(0) } })
    const fixes = {
      ...fixesOf(400, (t) => ({ north: 1.4 * t, h: 20 + t / 20, acc: 4, air: 1010, speed: 1.4 })),
      after: [200],
    }
    await keepLines(app, begun.id, stepLines(1, 52_341, begun.startedAt))
    await finishWith(app, { id: begun.id, at: at(8), startedAt: begun.startedAt }, fixes)
    const params = { id: begun.id }
    const { item: done } = await app.ask(activities.get, { params })
    const { text: whole } = await app.file(activities.file, { params })
    await page.open('/settings/data')
    await page.tap('Export')
    await page.tap('Activities')
    await page.tap('Export 1')
    await expect.poll(page.sheet, { timeout: 3000 }).toMatch(/\.gpx \d+ KB Share Save$/)
    await page.tap('Close')
    const file = new File([given()], 'walk.gpx')
    await app.ask(activities.remove, { params })

    await page.tap('Import')
    await page.tap('GPX')
    await page.give(file)
    expect(page.sheet()).toBe('GPX Morning walk 20 Dec, 7 min 557 m Import 1')
    await page.tap('Import 1')
    const { item: brought } = await app.ask(activities.get, { params })
    expect(brought, 'the same, with the logo of Gramiette').toEqual({ ...done, fromApp: 'gramiette' })
    const again = await app.file(activities.file, { params })
    expect(again.text.replace(/("fromApp": ?)"gramiette"/, '$1null')).toBe(whole)
    expect(whole, 'the steps too, as the phone counted them').toMatch(/"stepDetector": .*"stepCounter": .*52341/s)
    await page.tap('Import')
    await page.tap('GPX')
    await page.give(file)
    expect(page.sheet(), 'the second time it is there').toContain('already here')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the days between the two ends', async ({ app, page, given }) => {
    await newcomer(app)
    for (const [date, value] of [
      ['2026-12-19', 72],
      ['2026-12-24', 71],
    ] as const)
      await app.ask(readings.add, { body: { date, kind: 'weight', value } })
    await page.open('/settings/data')
    await page.tap('Export')
    await page.tap('Weight')
    expect(page.sheet()).toBe('Weight 19 Dec 2026 28 Dec 2026 Export')
    await page.swipe('Start', 2 * 40)
    await page.swipe('End', -3 * 40)
    expect(page.sheet()).toBe('Weight 21 Dec 2026 25 Dec 2026 Export')
    await page.tap('Export')
    await expect
      .poll(page.sheet, { timeout: 3000 })
      .toMatch(/^Weight gramiette-weights-2026-12-28\.csv 1 KB Share Save$/)
    expect(given()).toBe('\uFEFFdate,weight_kg,note,source\r\n2026-12-24,71,,\r\n')
    await page.tap('Back')
    expect(page.sheet()).toBe('Weight 21 Dec 2026 25 Dec 2026 Export')
    await page.tap('Back')
    await page.tap('Diary')
    expect(page.sheet(), 'and says when there is nothing').toBe('Diary Nothing here yet')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be left while it is made, and goes back when it fails', async ({ app, page, phone }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Export')
    const answers = heldBack()
    const tapped = page.tap('Everything')
    await expect.poll(page.sheet, { interval: 5 }).toBe('Everything Preparing')
    const back = page.tap('Back')
    await expect.poll(page.sheet, { interval: 5 }).toMatch(/^Export Everything/)
    answers.go()
    await Promise.all([tapped, back])
    expect(phone.methods(), 'the file is dropped').toEqual([])

    phone.answers(({ method }) => (method === 'finish' ? refuse('failed') : {}))
    await page.tap('Everything')
    await expect.poll(page.sheet).toMatch(/^Export Everything/)
  })
})
