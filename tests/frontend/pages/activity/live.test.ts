import { describe, expect } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { clockLine, placeLine } from '../../../plugins/builders/recording'
import { HEARD_FROM, networkLines } from '../../../plugins/builders/recorderLines'
import { it } from '../../../plugins/it/recordingPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is being recorded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts what somebody walks, and neither a stand nor a lost signal nor a pause', async ({
    page,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.waits(4)
    expect(page.text(), 'the clock waits for the first place').toMatch(/Finding you Distance 0 m Time 0:00/)
    await walker.goes(5, { acc: 40 })
    expect(page.text(), 'the dot is there, so nobody is looked for').toMatch(/Estimating within 40 m .*Distance 0 m/)
    await walker.goes(120)
    expect(page.text()).toMatch(
      /On foot 5 km\/h .*Distance 1[67]\d m .*Time 2:\d\d .*Climb 0 m Pace 12:\d\d \/km .*Pause/,
    )
    await walker.goes(60, { speed: 0 })
    expect(page.text(), 'who stands').toMatch(/Standing still .*Distance 17\d m .*Time 2:0\d/)
    await walker.waits(20)
    expect(page.text(), 'nothing is heard for a while').toMatch(/No signal .*Distance 17\d m/)
    await walker.goes(10)
    expect(page.text()).toMatch(/On foot 5 km\/h .*Distance 1[78]\d m/)
    await walker.goes(20, { acc: 60 })
    expect(page.text(), 'guessed metres stand beside those that are known').toMatch(
      /Estimating within 60 m .*Distance \+2\d m 1\d\d m .*Pace 1[12]:\d\d \/km/,
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has found somebody whose place was heard just before Start', async ({ app, page, phone, walker, hasMap }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere(40)
    await page.tap('Start')
    const { item } = await app.ask(activities.going, {})
    const goingSince = new Date(Date.parse(item?.startedAt ?? '') + 340).toISOString()
    phone.clock = { seconds: 0, goingSince }
    const heard = { ...HEARD_FROM, t: -2, acc: 40, isOfNetworks: true }
    phone.lines.push(clockLine('start', 0.34, phone.startedAt), placeLine(heard, phone.startedAt))
    await walker.waits(4)
    expect(page.text(), 'its second is written in tenths, the clock in thousandths').toMatch(/Estimating within 40 m/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops with a pause, goes on without the way in between, and is saved, reopened and gone on with', async ({
    app,
    page,
    phone,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(300)
    await page.tap('Pause')
    const paused = /Paused Distance 4[12]\d m Time (4:59|5:00) .*Finish Resume/.exec(page.text())
    expect(paused).not.toBeNull()
    walker.at.north += 1000
    walker.at.isAgain = true
    await walker.waits(120)
    expect(page.text(), 'the clock stands').toContain(`Time ${paused?.[1]}`)
    await page.tap('Resume')
    await walker.goes(300)
    expect(page.text(), 'as long again, without the kilometre in between').toMatch(/Distance 83\d m .*Time 9:5\d/)
    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk Today, 12:00 .*Distance 83\d m .*Saved Keep going/)
    const [saved] = (await app.ask(activities.list, { query: { from: '2026-12-28', to: '2026-12-28' } })).items
    expect(saved?.distanceM).toBeGreaterThan(830)
    expect(phone.phone.methods()).toContain('stop')

    await page.tap('Keep going')
    walker.at.isAgain = true
    await walker.goes(60)
    expect(page.text()).toMatch(/On foot 5 km\/h .*Distance 9[12]\d m/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks for the place again after a pause, and the clock waits for it without a jump', async ({
    page,
    phone,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(120)
    await page.tap('Pause')
    expect(page.text()).toMatch(/Paused .*Time 1:59 /)
    await walker.waits(180)
    await page.tap('Resume')
    for (const [seconds, after] of [
      [1, 'after a second'],
      [4, 'after five'],
    ] as const) {
      await walker.waits(seconds)
      expect.soft(page.text(), after).toMatch(/Finding you Distance 16\d m Time 1:59 /)
    }
    await walker.waits(7)
    expect.soft(page.text(), 'after twelve').toMatch(/No signal Distance 16\d m Time 1:59 /)
    walker.at.isAgain = true
    await walker.goes(1)
    expect.soft(page.text(), 'the first place').toMatch(/On foot 5 km\/h .*Distance 16\d m Time 1:59 /)
    await walker.goes(10)
    expect.soft(page.text(), 'ten seconds later').toMatch(/On foot 5 km\/h .*Distance 1[78]\d m Time 2:09 /)

    walker.at.isAgain = true
    await walker.waits(180)
    phone.clock = { seconds: 0, goingSince: new Date(phone.now).toISOString() }
    await walker.waits(5)
    expect.soft(page.text(), 'gone on with from the notice').toMatch(/Finding you Distance 1[78]\d m Time 2:09 /)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cannot be finished before somebody moved, and comes back with Undo when it was discarded', async ({
    page,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(60, { speed: 0 })
    await page.tap('Pause')
    expect(page.has('Finish')).toBe(false)
    walker.at.isAgain = true
    await page.tap('Resume')
    await walker.goes(120, { felt: false })
    expect(page.text(), 'worked out where the phone says no speed').toMatch(/On foot 5 km\/h .*Distance 16\d m/)
    await page.tap('Pause')
    await page.tap('Discard')
    expect(page.text()).toMatch(/This week 0 activities .*Discarded Undo/)
    await page.tap('Undo')
    expect(page.text()).toMatch(/Distance 16\d m .*Time/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps and counts every place the phone was told, in the order they were measured, however late one comes', async ({
    app,
    page,
    phone,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(120)
    const late = [...phone.lines.splice(60, 20), ...networkLines([30, 62.5, 119.5], { off: 80 }, phone.startedAt)]
    await walker.goes(60)
    phone.lines.push(...late)
    await walker.goes(60)
    expect(page.text(), 'the networks change nothing beside the satellites').toMatch(
      /Distance 33\d m .*Time (3:59|4:00)/,
    )
    await page.tap('Pause')
    await page.tap('Finish')
    const [saved] = (await app.ask(activities.list, { query: { from: '2026-12-28', to: '2026-12-28' } })).items
    const { item } = await app.ask(activities.get, { params: { id: saved?.id ?? '' } })
    const { t = [], networks } = item.fixes ?? {}
    expect(t, 'as many as the phone was told').toHaveLength(
      phone.lines.filter((line) => !line.startsWith('{"clock"')).length,
    )
    expect(t).toEqual([...t].sort((one, other) => one - other))
    expect(networks?.map((i) => t[i])).toEqual([30, 62.5, 119.5])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts at once where the satellites are rough, estimates all the way, and is saved so', async ({
    page,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere(45)
    await page.tap('Start')
    await walker.goes(300, { acc: 45 })
    expect(page.text()).toMatch(/Estimating within 45 m .*Distance 41\d m Time (4:59|5:00)/)
    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk Today, 12:00 .*Distance 4[12]\d m .*Time (4:59|5:00) .*Saved/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on with the networks alone where no satellite is heard', async ({ page, phone, walker, hasMap }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere(30)
    await page.tap('Start')
    phone.lines.push(
      clockLine('start', 0, phone.startedAt),
      ...networkLines(
        Array.from({ length: 42 }, (_, i) => 1 + 7 * i),
        {},
        phone.startedAt,
      ),
    )
    await walker.waits(290)
    expect(page.text()).toMatch(/Estimating within 25 m .*Distance 40\d m Time 4:4\d/)
    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk Today, 12:00 .*Distance (39|40|41)\d m .*Saved/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the time of a way nobody heard a place of', async ({ app, page, walker, hasMap }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.waits(1200)
    expect(page.text()).toMatch(/Finding you Distance 0 m Time (19:59|20:00)/)
    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk Today, 12:00 Distance 0 m Time (19:59|20:00) .*Saved Keep going/)
    expect(page.has('Edit route'), 'there is no line to change').toBe(false)
    expect(page.has('Delete')).toBe(true)
    const [saved] = (await app.ask(activities.list, { query: { from: '2026-12-28', to: '2026-12-28' } })).items
    expect(saved).toMatchObject({ distanceM: 0, climbM: null, outline: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands at the last known second when the phone ended the recorder in the middle of a line', async ({
    page,
    phone,
    walker,
    hasMap,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(120)
    phone.lines.push('{"gps":{"latitude":48.8')
    phone.clock = null
    await walker.waits(600)
    expect(page.text(), 'ten minutes of nothing are not walked').toMatch(/Distance 16\d m .*Time (1:5\d|2:00)/)
  })
})
