import { drizzle } from 'drizzle-orm/pglite'
import { gunzipSync, gzipSync } from 'node:zlib'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { migrate } from '@/entrypoints/worker/migrate'
import { record } from '../../builders/foods'
import { everything, fillDiary, type Made } from '../../builders/fullDiary'
import { network } from '../../stubs/network'
import { emptyStorage, stubStorage } from '../../stubs/phoneStorage'
import { asking, type TestApp } from '../../support/openApp'
import { packed, shippedWith } from '../../support/packedDatabase'
import { startWorker } from '../../support/startWorker'

type Bytes = Uint8Array<ArrayBuffer>

vi.mock('@electric-sql/pglite', async () => (await import('../../stubs/pgliteWithSearch')).pgliteWithSearch())

const BACKUP = 'http://localhost/api/v1/backup'
const IMPORT = 'http://localhost/api/v1/me/import'

// Everything is written, kept in a file and erased, through the worker itself. Taken back in, every screen's question
// has the answer it had before.
describe('the files a full diary is kept in', () => {
  const storage = emptyStorage()
  let send: (request: Request) => Promise<Response>
  let app: TestApp
  let made: Made
  let before: Record<string, unknown>
  let backup: Bytes
  let exported: string

  const post = (url: string, body: Bytes | string): Promise<Response> =>
    send(new Request(url, { method: 'POST', body }))

  async function erase(): Promise<void> {
    await app.ask(profile.erase, {})
    const { meals } = await app.ask(diary.day, { params: { date: '2026-12-07' } })
    expect(meals.flatMap(({ entries }) => entries)).toEqual([])
    expect((await app.ask(recipes.list, {})).items).toEqual([])
    expect((await app.ask(profile.get, {})).user.displayName).toBe('')
  }

  beforeAll(async () => {
    const shipped = await shippedWith(
      record({ sourceId: '1', name: 'Oats', nutrients: { energy: 379, protein: 13 } }),
      record({ sourceId: '2', name: 'Milk', nutrients: { energy: 60, protein: 3.4 } }),
    )
    // a key and a photo an early version kept beside the database
    storage.marks.set('keys/ai.json', new Uint8Array([1])).set('meal-photos/1.jpg', new Uint8Array([1]))
    stubStorage(storage)
    network({ 'seed.bundle': () => new Response(shipped), 'catalogue.json': { status: 404 } })
    send = await startWorker()
    app = asking(send)
    made = await fillDiary(app)
    before = await everything(app, made)
    exported = (await app.file(dataFiles.export, {})).text
    backup = new Uint8Array(await (await send(new Request(BACKUP))).arrayBuffer())
  }, 120_000)
  // every database that opens looks for newer food tables
  beforeEach(() => void network({ 'catalogue.json': { status: 404 } }))
  afterAll(() => vi.unstubAllGlobals())

  it('begin with a diary that is really there', () => {
    // 60 g oats, 100 g bread, and half of 200 g oats with 50 g bread
    const energy: unknown = expect.closeTo(379 * 0.6 + 250 + (379 * 2 + 125) / 2)
    expect(before).toMatchObject({
      day: { totals: { food: { totals: { energy } } } },
      recipes: { items: [{}] },
      savedMeals: { items: [{}] },
      favourites: { items: [{}] },
      measurements: { items: [{}] },
      intakes: { items: [{}] },
    })
  })

  it('do not have the photos and keys of an earlier version: they go when the database opens', () => {
    expect([...storage.marks.keys()]).toEqual([])
  })

  it('bring everything back from a backup', async () => {
    await erase()
    expect((await post(BACKUP, backup)).status).toBe(200)
    expect(await everything(app, made)).toEqual(before)
  })

  it('bring everything back from an export', async () => {
    await erase()
    await app.ask(dataFiles.import, { body: JSON.parse(exported) })
    expect(sameForThePerson(await everything(app, made))).toEqual(sameForThePerson(before))
  })

  it.each<[string, () => Bytes | Promise<Bytes>]>([
    ['cut off half way', () => half(backup)],
    ['cut off at its last bytes', () => backup.slice(0, -4)],
    ['damaged in the middle', () => damaged(backup)],
    ['packed again without its second half', () => zipped(half(new Uint8Array(gunzipSync(backup))))],
    ['packed text', () => zipped('PG_VERSION')],
    ['empty', () => new Uint8Array(0)],
    ['of another app', () => bytesOf(packed((pg) => pg.exec('create table notes (id int)')))],
    ['without the food tables', () => bytesOf(packed((pg) => migrate(drizzle(pg))))],
  ])('refuse a backup %s, and nothing on the phone changes', async (_, file) => {
    const now = await everything(app, made)
    const response = await post(BACKUP, await file())
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: { code: 'not_a_backup' } })
    expect(await everything(app, made)).toEqual(now)
  })

  it.each<[string, () => string]>([
    ['cut off half way', () => exported.slice(0, exported.length / 2)],
    ['without its version', () => changed(exported, { version: undefined })],
    ['with a weight that is no number', () => withHeavyWeight(exported)],
  ])('refuse an export %s, and nothing on the phone changes', async (_, file) => {
    const now = await everything(app, made)
    expect((await post(IMPORT, file())).status).toBe(400)
    expect(await everything(app, made)).toEqual(now)
  })

  it.each([
    ['just after midnight', new Date(2026, 9, 15, 0, 30)],
    ['just before it', new Date(2026, 9, 15, 23, 30)],
  ])('have the day of the phone in their name %s', async (_, now) => {
    vi.useFakeTimers({ now, toFake: ['Date'] })
    const { headers } = await send(new Request(BACKUP)).finally(() => vi.useRealTimers())
    expect(headers.get('content-disposition')).toContain('filename="portion-backup-2026-10-15.tar.gz"')
  })
})

const half = (bytes: Bytes): Bytes => bytes.slice(0, Math.floor(bytes.length / 2))
const zipped = (content: Bytes | string): Bytes => new Uint8Array(gzipSync(content))
const bytesOf = async (file: Promise<Blob>): Promise<Bytes> => new Uint8Array(await (await file).arrayBuffer())

// Some bytes in the middle turned over.
const damaged = (bytes: Bytes): Bytes =>
  bytes.map((byte, i) => (Math.abs(i - bytes.length / 2) < 50 ? byte ^ 0xff : byte))

const changed = (file: string, change: object): string =>
  JSON.stringify({ ...z.record(z.string(), z.unknown()).parse(JSON.parse(file)), ...change })

function withHeavyWeight(file: string): string {
  const [first, ...others] = ExportFile.parse(JSON.parse(file)).bodyWeights
  return changed(file, { bodyWeights: [{ ...first, weightKg: 'heavy' }, ...others] })
}

// Whose they are is a number this phone gives itself, and when a row was last touched is not in a file.
function sameForThePerson(all: Record<string, unknown>): unknown {
  const { user } = z.object({ user: z.object({ id: z.string() }) }).parse(all.person)
  const text = JSON.stringify(all, (key, value: unknown) => (key === 'updatedAt' ? undefined : value))
  return JSON.parse(text.replaceAll(user.id, '<person>'))
}
