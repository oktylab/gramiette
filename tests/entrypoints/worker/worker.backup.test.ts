import { gunzipSync, gzipSync } from 'node:zlib'
import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { z } from 'zod'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { record } from '../../plugins/builders/foods'
import { everything, fillDiary } from '../../plugins/builders/fullDiary'
import { network } from '../../plugins/stubs/network'
import { emptyStorage, stubStorage } from '../../plugins/stubs/phoneStorage'
import { asking } from '../../plugins/app'
import { packed, shippedWith } from '../../plugins/packedDatabase'
import { startWorker } from '../../plugins/startWorker'

type Bytes = Uint8Array<ArrayBuffer>

vi.mock('@electric-sql/pglite', async () => (await import('../../plugins/stubs/pgliteWithSearch')).pgliteWithSearch())

/**
 * `storage`: the phone; `send(request)`: asks the worker that runs on it; `app`: does so by endpoint; `made`: ids of what
 * is in the diary; `told`: how far the worker said it was; `kept`: every answer `before` anything was erased, and the two files it was then kept in;
 * `post(path, body)`: gives the worker a file; `erase()`: erases all, and says what is left
 */
const it = base
  .extend('storage', { scope: 'file' }, () => {
    const storage = emptyStorage()
    // a key and a photo an early version kept beside the database
    storage.marks.set('keys/ai.json', new Uint8Array([1])).set('meal-photos/1.jpg', new Uint8Array([1]))
    return storage
  })
  .extend('told', { scope: 'file' }, (): number[] => [])
  .extend('send', { scope: 'file' }, async ({ storage, told }) => {
    const shipped = await shippedWith(
      record({ sourceId: '1', name: 'Oats', nutrients: { energy: 379, protein: 13 } }),
      record({ sourceId: '2', name: 'Milk', nutrients: { energy: 60, protein: 3.4 } }),
    )
    stubStorage(storage)
    network({ 'seed.bundle': () => new Response(shipped), 'catalogue.json': { status: 404 } })
    return startWorker((done) => told.push(done))
  })
  .extend('app', { scope: 'file' }, ({ send }) => asking(send))
  .extend('made', { scope: 'file' }, ({ app }) => fillDiary(app))
  // all at once: a test that takes a file back in gives the person another id
  .extend('kept', { scope: 'file' }, async ({ send, app, made }) => {
    const before = await everything(app, made)
    const { text: exported } = await app.file(dataFiles.export, {})
    // the clock of the tests is ahead of UTC, where it is still the day before
    vi.useFakeTimers({ now: new Date(2026, 9, 15, 0, 30), toFake: ['Date'] })
    const answer = await send(new Request('http://localhost/api/v1/backup'))
    vi.useRealTimers()
    const savedAs = answer.headers.get('content-disposition')
    return { before, exported, savedAs, backup: await answer.bytes() }
  })
  .extend('post', ({ send }) => (path: 'backup' | 'me/import', body: Bytes | string) => {
    return send(new Request(`http://localhost/api/v1/${path}`, { method: 'POST', body }))
  })
  .extend('erase', ({ app }) => async () => {
    await app.ask(profile.erase, {})
    const { meals } = await app.ask(diary.day, { params: { date: '2026-12-07' } })
    const { items } = await app.ask(recipes.list, {})
    const { user } = await app.ask(profile.get, {})
    return { entries: meals.flatMap(({ entries }) => entries), recipes: items, displayName: user.displayName }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Everything is written, kept in a file and erased, through the worker itself. Taken back in, every screen's question
// has the answer it had before.
describe('the files a full diary is kept in', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // every database that opens looks for newer food tables
  beforeEach(() => void network({ 'catalogue.json': { status: 404 } }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin with a diary that is really there', ({ kept }) => {
    // 60 g oats, 100 g bread, and half of 200 g oats with 50 g bread
    const energy: unknown = expect.closeTo(379 * 0.6 + 250 + (379 * 2 + 125) / 2)
    expect(kept.before).toMatchObject({
      day: { totals: { totals: { energy } } },
      recipes: { items: [{}, {}] },
      favourites: { items: [{}] },
      measurements: { items: [{}] },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('do not have the photos and keys of an earlier version: they go when the database opens', ({
    storage,
    made: _made,
  }) => {
    expect([...storage.marks.keys()]).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring everything back from a backup', async ({ app, made, kept, post, erase }) => {
    expect(await erase()).toEqual({ entries: [], recipes: [], displayName: '' })
    expect((await post('backup', kept.backup)).status).toBe(200)
    expect(await everything(app, made)).toEqual(kept.before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring everything back from an export', async ({ app, made, kept, erase }) => {
    // whose they are is a number this phone gives itself, and when a row was last touched is not in a file
    const sameForThePerson = (all: Record<string, unknown>): unknown => {
      const { user } = z.object({ user: z.object({ id: z.string() }) }).parse(all.person)
      const text = JSON.stringify(all, (key, value: unknown) => (key === 'updatedAt' ? undefined : value))
      return JSON.parse(text.replaceAll(user.id, '<person>'))
    }
    expect(await erase()).toEqual({ entries: [], recipes: [], displayName: '' })
    await app.ask(dataFiles.import, { body: JSON.parse(kept.exported) })
    expect(sameForThePerson(await everything(app, made))).toEqual(sameForThePerson(kept.before))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are no backup, and nothing on the phone changes', async ({ app, made, kept, post }) => {
    const { backup } = kept
    const Refusal = z.object({ error: z.object({ code: z.string() }) })
    const half = (bytes: Bytes): Bytes => bytes.slice(0, Math.floor(bytes.length / 2))
    const zipped = (content: Bytes | string): Bytes => new Uint8Array(gzipSync(content))
    const emptied = 'drop schema drizzle, public cascade; create schema public; create table notes (id int)'
    const ofAnotherApp = await packed((pg) => pg.exec(emptied))
    const withoutFoods = await packed()
    const files: Record<string, Bytes> = {
      'cut off half way': half(backup),
      'cut off at its last bytes': backup.slice(0, -4),
      'damaged in the middle': backup.map((byte, i) => (Math.abs(i - backup.length / 2) < 50 ? byte ^ 0xff : byte)),
      'packed again without its second half': zipped(half(new Uint8Array(gunzipSync(backup)))),
      'packed text': zipped('PG_VERSION'),
      empty: new Uint8Array(0),
      'of another app': await ofAnotherApp.bytes(),
      'without the food tables': await withoutFoods.bytes(),
    }
    const now = await everything(app, made)
    for (const [what, file] of Object.entries(files)) {
      const response = await post('backup', file)
      const { error } = Refusal.parse(await response.json())
      expect([what, response.status, error.code]).toEqual([what, 400, 'not_a_backup'])
    }
    expect(await everything(app, made)).toEqual(now)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are no export, and nothing on the phone changes', async ({ app, made, kept, post }) => {
    const { exported } = kept
    const whole = z.record(z.string(), z.unknown()).parse(JSON.parse(exported))
    const [first, ...others] = ExportFile.parse(whole).bodyReadings
    const heavy = [{ ...first, value: 'heavy' }, ...others]
    const files = {
      'cut off half way': exported.slice(0, exported.length / 2),
      'without its version': JSON.stringify({ ...whole, version: undefined }),
      'with a weight that is no number': JSON.stringify({ ...whole, bodyReadings: heavy }),
    }
    const now = await everything(app, made)
    for (const [what, file] of Object.entries(files)) expect((await post('me/import', file)).status, what).toBe(400)
    expect(await everything(app, made)).toEqual(now)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say how far they are while they are made and taken back in', async ({ send, post, kept, told }) => {
    for (const work of [() => send(new Request('http://localhost/api/v1/backup')), () => post('backup', kept.backup)]) {
      told.length = 0
      await work()
      expect([told.length > 2, Math.max(...told)]).toEqual([true, 1])
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have the day of the phone in their name, just after midnight too', ({ kept }) => {
    expect(kept.savedAs).toContain('filename="gramiette-backup-2026-10-15.tar.gz"')
  })
})
