import { readFileSync } from 'node:fs'
import { describe, expect } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { profile } from '@/shared/schemas/profile/profile'
import { gpxOf } from '../../../plugins/builders/gpx'
import { mapsKept } from '../../../plugins/builders/keptMaps'
import { newcomer } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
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
  it('restores only a file of this app, and asks before', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Restore')
    await page.tap('Choose a file')
    await page.give(new File(['  {"format": '], 'export.json'))
    expect(page.text()).toContain('This file cannot be restored.')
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
  it('saves a copy by itself into a folder of the phone', async ({ app, page }) => {
    const phone = stubPhone('Backup')
    let folder: string | undefined
    phone.answers(({ method }) => (method === 'pick' ? { name: folder } : {}))
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Automatic')
    await page.tap('Every day')
    expect(page.row('Automatic'), 'without a folder').toBe('Off')
    folder = 'Documents'
    await page.tap('Automatic')
    await page.tap('Every day')
    expect(page.text()).toContain('Automatic Every day Folder Documents Keep 7 copies')
    await page.tap('Keep')
    expect(page.sheet()).toContain('3 copies 7 copies 14 copies 30 copies')
    await page.tap('3 copies')
    expect(page.row('Keep')).toBe('3 copies')
    folder = 'Backups'
    await page.tap('Folder')
    expect(page.row('Folder')).toBe('Backups')
    await page.tap('Automatic')
    await page.tap('Off')
    expect(page.has('Folder')).toBe(false)
    expect(phone.methods().at(-1), 'the phone lets the folder go').toBe('forget')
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives everything away as a file', async ({ app, page }) => {
    const phone = stubPhone('Files')
    await newcomer(app)
    await page.open('/settings/data')
    await page.tap('Export')
    await page.tap('Diary')
    await page.tap('Activities')
    expect(phone.calls.filter(({ method }) => method === 'save').map(({ options }) => options)).toEqual([
      { name: 'gramiette-diary-2026-12-28.csv', mime: 'text/csv' },
      { name: 'gramiette-activities-2026-12-28.zip', mime: 'application/zip' },
    ])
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
    expect(page.text()).toContain('Your diary On this phone Your routes On this phone Account None')
    await page.tap('Sources and licences')
    expect(page.text()).toContain('USDA FoodData Central Public domain (CC0 1.0) Anses-Ciqual Licence Ouverte 2.0')
    expect(page.text()).toContain('OpenStreetMap ODbL 1.0')
    expect(page.text()).toContain('Gramiette AGPL-3.0')
    await page.open('/settings/nothing')
    expect(page.text(), 'an address that is no page opens the plan').toContain('My plan')
    await page.open('/settings/maps')
    expect(page.text()).toContain('No maps yet')
    expect(page.has('Open the map')).toBe(true)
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
