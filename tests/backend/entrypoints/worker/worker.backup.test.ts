import { gunzipSync, gzipSync } from 'node:zlib'
import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { z } from 'zod'
import { backup } from '@/shared/schemas/profile/backup'
import { dataFiles, ExportFile } from '@/shared/schemas/profile/dataFiles'
import { diary } from '@/shared/schemas/diary/diary'
import { profile } from '@/shared/schemas/profile/profile'
import { foods } from '@/shared/schemas/foods/foods'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { asking } from '../../../plugins/app'
import { noteAsked } from '../../../plugins/asked'
import { record } from '../../../plugins/builders/foods'
import { everything, fillDiary } from '../../../plugins/builders/fullDiary'
import { packed, shippedWith } from '../../../plugins/packedDatabase'
import { startWorker } from '../../../plugins/startWorker'
import { network } from '../../../plugins/stubs/network'
import { emptyStorage, stubStorage } from '../../../plugins/stubs/phoneStorage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Bytes = Uint8Array<ArrayBuffer>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
vi.mock('@electric-sql/pglite', async () =>
  (await import('../../../plugins/stubs/pgliteWithSearch')).pgliteWithSearch(),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('storage', { scope: 'file' }, () => {
    const storage = emptyStorage()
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
  .extend('save', { scope: 'file' }, ({ send }) => async () => {
    noteAsked(backup.get)
    return send(new Request(`http://localhost${backup.get.path}`))
  })
  .extend('kept', { scope: 'file' }, async ({ save, app, made }) => {
    const before = await everything(app, made)
    const { text: exported } = await app.file(dataFiles.export, {})
    vi.useFakeTimers({ now: new Date(2026, 9, 15, 0, 30), toFake: ['Date'] })
    const answer = await save()
    vi.useRealTimers()
    const savedAs = answer.headers.get('content-disposition')
    return { before, exported, savedAs, backup: await answer.bytes() }
  })
  .extend('post', ({ send }) => ({ path, method }: EndpointSpec, body: Bytes | string) => {
    return send(new Request(`http://localhost${path}`, { method, body }))
  })
  .extend('erase', ({ app }) => async () => {
    await app.ask(profile.remove, {})
    const { meals } = await app.ask(diary.get, { params: { date: '2026-12-07' } })
    const { items } = await app.ask(foods.own, {})
    const { item: user } = await app.ask(profile.get, {})
    return { entries: meals.flatMap(({ entries }) => entries), own: items, displayName: user.displayName }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the files a full diary is kept in', () => {
  beforeEach(() => void network({ 'catalogue.json': { status: 404 } }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin with a diary that is really there', ({ kept }) => {
    const energy: unknown = expect.closeTo(379 * 0.6 + 250 + (379 * 2 + 125) / 2)
    expect(kept.before).toMatchObject({
      day: { totals: { totals: { energy } } },
      own: { items: [{}, {}, {}] },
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
    expect(await erase()).toEqual({ entries: [], own: [], displayName: '' })
    const answer = await post(backup.restore, kept.backup)
    expect(backup.restore.answer.parse(await answer.json())).toEqual({ ok: true })
    noteAsked(backup.restore)
    expect(await everything(app, made)).toEqual(kept.before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring everything back from an export', async ({ app, made, kept, erase }) => {
    const sameForThePerson = (all: Record<string, unknown>): unknown => {
      const { item: user } = z.object({ item: z.object({ id: z.string() }) }).parse(all.person)
      const text = JSON.stringify(all, (key, value: unknown) => (key === 'updatedAt' ? undefined : value))
      return JSON.parse(text.replaceAll(user.id, '<person>'))
    }
    expect(await erase()).toEqual({ entries: [], own: [], displayName: '' })
    await app.ask(dataFiles.import, { body: JSON.parse(kept.exported) })
    expect(sameForThePerson(await everything(app, made))).toEqual(sameForThePerson(kept.before))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are no backup, and nothing on the phone changes', async ({ app, made, kept, post }) => {
    const Refusal = z.object({ error: z.object({ code: z.string() }) })
    const half = (bytes: Bytes): Bytes => bytes.slice(0, Math.floor(bytes.length / 2))
    const zipped = (content: Bytes | string): Bytes => new Uint8Array(gzipSync(content))
    const emptied = 'drop schema drizzle, public cascade; create schema public; create table notes (id int)'
    const packedAs = async (sql: string): Promise<Bytes> => (await packed((pg) => pg.exec(sql))).bytes()
    const files: Record<string, Bytes> = {
      'cut off half way': half(kept.backup),
      'cut off at its last bytes': kept.backup.slice(0, -4),
      'damaged in the middle': kept.backup.map((byte, i) =>
        Math.abs(i - kept.backup.length / 2) < 50 ? byte ^ 0xff : byte,
      ),
      'packed again without its second half': zipped(half(new Uint8Array(gunzipSync(kept.backup)))),
      'packed text': zipped('PG_VERSION'),
      empty: new Uint8Array(0),
      'of another app': await packedAs(emptied),
      'without the food tables': await packedAs(''),
      'of an older version': await packedAs('truncate drizzle.__drizzle_migrations'),
    }
    const codes = new Map([['of an older version', 'older_version']])
    const now = await everything(app, made)
    for (const [what, file] of Object.entries(files)) {
      const response = await post(backup.restore, file)
      const { error } = Refusal.parse(await response.json())
      expect([what, response.status, error.code]).toEqual([what, 400, codes.get(what) ?? 'not_a_backup'])
    }
    for (const code of ['not_a_backup', 'older_version']) noteAsked(backup.restore, code)
    expect(await everything(app, made)).toEqual(now)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are no export, and nothing on the phone changes', async ({ app, made, kept, post }) => {
    const whole = z.record(z.string(), z.unknown()).parse(JSON.parse(kept.exported))
    const heavy = ExportFile.parse(whole).records.map((row) => ({ ...row, data: { kind: 'weight', value: 'heavy' } }))
    const files = {
      'cut off half way': kept.exported.slice(0, kept.exported.length / 2),
      'without its version': JSON.stringify({ ...whole, version: undefined }),
      'with a weight that is no number': JSON.stringify({ ...whole, records: heavy }),
    }
    const now = await everything(app, made)
    for (const [what, file] of Object.entries(files))
      expect((await post(dataFiles.import, file)).status, what).toBe(400)
    expect(await everything(app, made)).toEqual(now)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say how far they are while they are made and taken back in', async ({ save, post, kept, told }) => {
    for (const work of [save, () => post(backup.restore, kept.backup)]) {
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
