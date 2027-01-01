import { gunzipSync, gzipSync } from 'node:zlib'
import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { z } from 'zod'
import { backup } from '@/shared/schemas/profile/backup'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { diary } from '@/shared/schemas/diary/diary'
import { profile } from '@/shared/schemas/profile/profile'
import { foods } from '@/shared/schemas/foods/foods'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import { asking } from '../../../plugins/app'
import { noteAsked } from '../../../plugins/asked'
import { linesIn } from '../../../plugins/logLines'
import { record } from '../../../plugins/builders/foods'
import { oldBackup } from '../../../plugins/builders/oldBackup'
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
  .extend('logged', { scope: 'file' }, (): string[] => [])
  .extend('send', { scope: 'file' }, async ({ storage, told, logged }) => {
    const shipped = await shippedWith(
      record({ sourceId: '1', name: 'Oats', nutrients: { energy: 379, protein: 13 } }),
      record({ sourceId: '2', name: 'Milk', nutrients: { energy: 60, protein: 3.4 } }),
    )
    stubStorage(storage)
    network({ 'seed.bundle': () => new Response(shipped), 'catalogue.json': { status: 404 } })
    return startWorker(
      (done) => told.push(done),
      (lines) => logged.push(lines),
    )
  })
  .extend('app', { scope: 'file' }, ({ send }) => asking(send))
  .extend('made', { scope: 'file' }, ({ app }) => fillDiary(app))
  .extend('kept', { scope: 'file' }, async ({ app, made }) => {
    const before = await everything(app, made)
    const { text: exported } = await app.file(dataFiles.export, {})
    const { db } = await openDatabase.scope()
    return { before, exported, backup: await (await oldBackup(db)).bytes() }
  })
  .extend('post', ({ send }) => ({ path, method }: EndpointSpec, body: Bytes | string) => {
    return send(new Request(`http://localhost${path}`, { method, body }))
  })
  .extend(
    'taken',
    ({ app, made, post }) =>
      async (files: Record<string, Bytes>, refused = 'not_a_backup'): Promise<string[]> => {
        const Refusal = z.object({ error: z.object({ code: z.string() }) })
        const before = JSON.stringify(await everything(app, made))
        const wrong: string[] = []
        for (const [what, file] of Object.entries(files)) {
          const response = await post(backup.restore, file)
          const code = response.ok ? 'taken' : Refusal.parse(await response.json()).error.code
          if (code !== refused) wrong.push(`${what}: ${code}`)
        }
        noteAsked(backup.restore, refused)
        const after = JSON.stringify(await everything(app, made))
        return after === before ? wrong : [...wrong, 'something is not as it was']
      },
  )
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
  it('bring everything back, a backup of an earlier version and the export, and say how far they are', async ({
    app,
    storage,
    told,
    made,
    kept,
    post,
    erase,
  }) => {
    const nothing = { entries: [], own: [], displayName: '' }
    const energy: unknown = expect.closeTo(379 * 0.6 + 250 + (379 * 2 + 125) / 2)
    expect(kept.before, 'a diary that is really there').toMatchObject({
      day: { totals: { totals: { energy } } },
      own: { items: [{}, {}, {}] },
      favourites: { items: [{}] },
      measurements: { items: [{}] },
    })
    expect([...storage.marks.keys()], 'photos and keys of an earlier version').toEqual([])

    expect(await erase()).toEqual(nothing)
    told.length = 0
    const answer = await post(backup.restore, kept.backup)
    expect(backup.restore.answer.parse(await answer.json())).toEqual({ ok: true })
    noteAsked(backup.restore)
    expect([told.length > 2, Math.max(...told)]).toEqual([true, 1])
    expect(await everything(app, made)).toEqual(kept.before)

    const sameForThePerson = (all: Record<string, unknown>): unknown => {
      const { item: user } = z.object({ item: z.object({ id: z.string() }) }).parse(all.person)
      const text = JSON.stringify(all, (key, value: unknown) => (key === 'updatedAt' ? undefined : value))
      return JSON.parse(text.replaceAll(user.id, '<person>'))
    }
    expect(await erase()).toEqual(nothing)
    await app.ask(dataFiles.import, { body: new Blob([kept.exported]) })
    expect(sameForThePerson(await everything(app, made))).toEqual(sameForThePerson(kept.before))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are torn, and nothing on the phone changes', async ({ kept, taken }) => {
    const half = (bytes: Bytes): Bytes => bytes.slice(0, Math.floor(bytes.length / 2))
    const middle = kept.backup.length / 2
    expect(
      await taken({
        'cut off half way': half(kept.backup),
        'cut off at its last bytes': kept.backup.slice(0, -4),
        'damaged in the middle': kept.backup.map((byte, i) => (Math.abs(i - middle) < 50 ? byte ^ 0xff : byte)),
        'packed again without its second half': new Uint8Array(gzipSync(half(new Uint8Array(gunzipSync(kept.backup))))),
        'packed text': new Uint8Array(gzipSync('PG_VERSION')),
        empty: new Uint8Array(0),
      }),
    ).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused when they are the database of something else, or of an older version', async ({ taken }) => {
    const emptied = 'drop schema drizzle, public cascade; create schema public; create table notes (id int)'
    const packedAs = async (sql: string): Promise<Bytes> => (await packed((pg) => pg.exec(sql))).bytes()
    expect(
      await taken({ 'of another app': await packedAs(emptied), 'without the food tables': await packedAs('') }),
    ).toEqual([])
    expect(
      await taken({ 'of an older version': await packedAs('truncate drizzle.__drizzle_migrations') }, 'older_version'),
    ).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are in the logs by how long they took and why they were refused, never by what is in them', async ({
    kept,
    post,
    logged,
  }) => {
    await post(backup.restore, kept.backup.slice(0, -4))
    const torn = { name: 'POST /api/v1/backup/restore', now: 'failed', status: 400 }
    await expect.poll(() => linesIn(logged.join(''))).toContainEqual(expect.objectContaining(torn))
    const lines = linesIn(logged.join(''))
    expect(lines).toContainEqual(
      expect.objectContaining({ from: 'engine', name: 'GET /api/v1/data-files/export', now: 'answered', status: 200 }),
    )
    expect(Math.max(...lines.map((line) => JSON.stringify(line).length))).toBeLessThan(12_000)
  })
})
