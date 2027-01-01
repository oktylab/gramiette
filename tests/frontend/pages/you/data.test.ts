import { readFileSync } from 'node:fs'
import { describe, expect, vi } from 'vitest'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { activities } from '@/shared/schemas/activity/activities'
import { profile } from '@/shared/schemas/profile/profile'
import { gpxOf } from '../../../plugins/builders/gpx'
import { mapsKept } from '../../../plugins/builders/keptMaps'
import { newcomer } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { heldBack } from '../../../plugins/slowEngine'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the data', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings the routes of another app, each once, and takes them back', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Import')
    await page.tap('GPX')
    await page.give(new File(['no routes'], 'a.gpx'))
    expect(page.text()).toContain('This is not a GPX file.')
    await page.tap('GPX')
    await page.give(new File([gpxOf(10)], 'a.gpx'))
    expect(page.sheet()).toBe('GPX Morning walk 10 Mar, 5 min 332 m Import 1')
    await page.tap('Import 1')
    expect((await app.ask(activities.times, {})).items).toMatchObject([{ startedAt: '2026-03-10T09:00:00.000Z' }])
    await page.tap('Import')
    await page.tap('GPX')
    await page.give(new File([gpxOf(10)], 'a.gpx'))
    expect(page.sheet(), 'the second time it is there').toBe('GPX Morning walk 10 Mar, already here 332 m')
    await page.tap(/Morning walk/)
    expect(page.sheet(), 'and cannot be picked').toBe('GPX Morning walk 10 Mar, already here 332 m')
    await page.tap('Close')
    await page.tap('Undo')
    expect((await app.ask(activities.times, {})).items).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('restores only a file of this app, asks before and shows that it is at work', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/data')
    const eaten = { mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'custom' } as const
    const custom = { name: 'Lentil soup', nutrients: { energy: 300 } }
    const { item } = await app.ask(diaryEntries.add, { body: { date: '2026-12-21', ...eaten, custom } })
    const { text: saved } = await app.file(dataFiles.export, {})
    await app.ask(diaryEntries.remove, { params: { id: item.id } })
    const eatenThen = async (): Promise<number | undefined> =>
      (await app.ask(diary.get, { params: { date: '2026-12-21' } })).totals.totals.energy
    const restarts = vi.spyOn(window.location, 'replace').mockReturnValue()

    await page.tap('Restore')
    expect(page.sheet()).toBe(
      'Restore Everything on this phone is replaced by what is in the file. Choose a file Cancel',
    )
    await page.tap('Cancel')
    expect(page.sheet()).toBe('')
    await page.tap('Restore')
    await page.tap('Choose a file')
    await page.give(new File(['  {"format": '], 'export.json'))
    await expect.poll(page.text, { timeout: 3000 }).toContain('This file cannot be restored.')
    expect(page.sheet(), 'nobody is kept there').toBe('')
    await page.tap('Restore')
    await page.tap('Choose a file')
    const packed = heldBack()
    const broken = page.give(new File([new Uint8Array([0x1f, 0x8b])], 'photos.tar.gz'))
    await expect.poll(page.sheet, { interval: 5 }).toBe('Restore Restoring, 0 % photos.tar.gz')
    packed.go()
    await broken
    expect(page.sheet(), 'nor by a backup that is broken').toBe('')
    expect(await eatenThen()).toBeUndefined()

    await page.tap('Restore')
    await page.tap('Choose a file')
    const answers = heldBack()
    const given = page.give(new File([saved], 'gramiette.json'))
    await expect.poll(() => page.sheet(), { interval: 5 }).toBe('Restore Restoring gramiette.json')
    const back = page.back()
    expect([page.has('Close'), page.has('Back')], 'it cannot be stopped half way').toEqual([false, false])
    expect(page.sheet(), 'by the way back of the phone neither').toBe('Restore Restoring gramiette.json')
    answers.go()
    await Promise.all([given, back])
    await expect.poll(page.text, { timeout: 3000 }).toContain('Restored')
    expect(page.sheet(), 'it goes by itself').toBe('')
    expect(await eatenThen()).toBe(300)
    await expect.poll(() => restarts.mock.calls, { timeout: 2000 }).toEqual([['/']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('erases everything once the word is typed', async ({ app, page }) => {
    await newcomer(app, { displayName: 'Ada' })
    await page.open('/settings/data')
    await page.tap('Erase everything')
    await page.tap('Erase everything')
    expect((await app.ask(profile.get, {})).item.displayName, 'without the word').toBe('Ada')
    await page.type('Type ERASE', ' erase ')
    await page.tap('Erase everything')
    expect((await app.ask(profile.get, {})).item.displayName).toBe('')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings only those that are picked, of several in one file', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Import')
    await page.tap('GPX')
    await page.give(new File([gpxOf(10, 11, 12)], 'a.gpx'))
    expect(page.sheet()).toBe(
      'GPX All Morning walk 12 Mar, 5 min 332 m Morning walk 11 Mar, 5 min 332 m Morning walk 10 Mar, 5 min 332 m Import 3',
    )
    await page.tap('All')
    expect(page.sheet(), 'none').toContain('Morning walk 10 Mar, 5 min 332 m Import')
    await page.tap('All')
    expect(page.sheet()).toContain('Import 3')
    await page.tap('All')
    await page.tap(/Morning walk 11 Mar/)
    await page.tap('Import 1')
    expect((await app.ask(activities.times, {})).items).toMatchObject([{ startedAt: '2026-03-11T09:00:00.000Z' }])

    await page.tap('Import')
    await page.tap('GPX')
    await page.give(new File([gpxOf(10, 11, 12)], 'a.gpx'))
    expect(page.sheet(), 'of the same file only what is new').toBe(
      'GPX All Morning walk 12 Mar, 5 min 332 m Morning walk 11 Mar, already here 332 m Morning walk 10 Mar, 5 min 332 m Import 2',
    )
    await page.tap('All')
    await page.tap('All')
    expect(page.sheet()).toContain('Import 2')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows a way of FitoTrack again, also when it was moved there by an hour', async ({ app, page }) => {
    await newcomer(app)
    const bring = async (name: string): Promise<string> => {
      await page.tap('Import')
      await page.tap('FitoTrack')
      await page.give(new File([readFileSync(`tests/plugins/stubs/answers/${name}`)], name))
      return page.sheet()
    }
    await page.open('/settings/data')
    expect(await bring('fitotrack-walk.ftb')).toBe('FitoTrack Morning walk 10 Mar, 5 min 333 m Import 1')
    await page.tap('Import 1')
    expect(await bring('fitotrack-walk-later.ftb')).toBe('FitoTrack Morning walk 10 Mar, already here 333 m')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lets Health Connect in and out, each way by itself', async ({ app, page }) => {
    await newcomer(app)
    const phone = stubPhone('Health')
    let isAllowed = false
    const at = '2026-12-28T07:10:00'
    const weight = ['Scale A', 'Scale B'].map((from, nth) => ({ at, value: 80 + nth, id: from, app: from }))
    phone.answers(({ method }) => {
      if (method === 'status') return { status: 'available' }
      return method === 'requestPermissions' ? { granted: isAllowed } : { weight, bodyFat: [] }
    })
    await page.open('/settings/data')
    await page.tap('Send my food')
    expect(page.text()).toContain('Health Connect did not allow it.')
    expect(page.isOn('Send my food')).toBe(false)
    isAllowed = true
    await page.tap('Send my food')
    expect([page.isOn('Send my food'), page.isOn('Read weight, body fat')]).toEqual([true, false])
    await page.tap('Read weight, body fat')
    await page.tap('Weight from')
    expect(page.sheet()).toBe('Weight from Every app Scale A Scale B')
    await page.tap('Scale B')
    expect(page.row('Weight from')).toBe('Scale B')
    await page.tap('Send my food')
    await page.tap('Read weight, body fat')
    expect([page.isOn('Send my food'), page.has('Weight from')], 'out again').toEqual([false, false])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the other pages', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('open, say what there is, and lead on', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    await page.tap('Wiki')
    expect(page.text()).toContain('Resting energy Daily burn and activity')
    await page.open('/settings/help')
    expect(page.text()).toContain('Privacy Your diary On this phone Your routes On this phone Account None')
    await page.tap('Sources and licences')
    expect(page.text()).toContain('USDA FoodData Central Public domain (CC0 1.0) Anses-Ciqual Licence Ouverte 2.0')
    expect(page.text()).toContain('OpenStreetMap ODbL 1.0')
    expect(page.text()).toContain('App Gramiette AGPL-3.0')
    await page.open('/settings/nothing')
    expect(page.text(), 'an address that is no page opens the plan').toContain('My plan')
    await page.open('/settings/maps')
    expect(page.text()).toContain('No maps yet')
    await page.tap('Open the map')
    expect(page.has('Open the map')).toBe(false)
    await page.open('/settings/history')
    expect(page.text()).toContain('No changes yet')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how much room a map of the phone takes, deletes it and takes that back', async ({ app, page }) => {
    await newcomer(app)
    mapsKept({ name: 'Lisbon', megabytes: 42 }, { name: '', megabytes: 7 })
    await page.open('/settings/maps')
    expect(page.text(), 'and one whose place has no name').toContain('Lisbon 42 MB Maps 7 MB')
    await page.tap('Delete Maps')
    await page.tap('Delete Lisbon')
    expect(page.text()).toContain('No maps yet')
    expect(page.text()).toContain('Lisbon Deleted Undo')
    await page.tap('Undo')
    expect(page.has('Delete Lisbon')).toBe(true)
  })
})
