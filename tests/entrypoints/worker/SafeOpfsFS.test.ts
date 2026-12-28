// The phone's only copy of the diary, after the app was killed at the worst moments.
import { PGlite } from '@electric-sql/pglite'
import { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { DatabaseBusy, DatabaseDamaged } from '@/entrypoints/worker/databaseErrors'
import { SafeOpfsFS } from '@/entrypoints/worker/SafeOpfsFS'
import { FakeOpfs } from '../../stubs/opfs'

const DIR = 'db'
// far too small on purpose, for the first start too: a new database is about 970 files
const POOL = { first: 500, ready: 40 }
const HELD_MS = 600

const List = z.object({ root: z.unknown(), pool: z.array(z.string()) })

const own = (): SafeOpfsFS => new SafeOpfsFS(DIR, POOL, HELD_MS)
const ofPglite = (): OpfsAhpFS => new OpfsAhpFS(DIR, { initialPoolSize: 1250, maintainedPoolSize: 40 })
const inData = (on: FakeOpfs): FakeOpfs['root']['files'] => on.folder(`${DIR}/data`).files
const listOf = (on: FakeOpfs): z.infer<typeof List> => {
  const [base = ''] = on.text(DIR, 'state.txt').split('\n')
  return List.parse(JSON.parse(base))
}

async function open(on: FakeOpfs, fs: SafeOpfsFS | OpfsAhpFS = own()): Promise<PGlite> {
  vi.stubGlobal('navigator', on.navigator)
  const pg = new PGlite({ fs })
  await pg.waitReady
  return pg
}

async function numberFrom(pg: PGlite, query: string): Promise<number> {
  const { rows } = await pg.query<{ n: number }>(query)
  return rows[0]?.n ?? NaN
}

const meals = (pg: PGlite): Promise<number> => numberFrom(pg, 'select count(*)::int as n from meals')

/** opens what the killed app left, counts, and closes */
async function after(left: FakeOpfs, fs?: OpfsAhpFS): Promise<number> {
  const pg = await open(left, fs)
  try {
    return await meals(pg)
  } finally {
    await pg.close()
  }
}

let phone: FakeOpfs
let live: PGlite
let fs: SafeOpfsFS
beforeAll(async () => {
  phone = new FakeOpfs()
  fs = own()
  live = await open(phone, fs)
  expect(fs.overflowed).toBeGreaterThan(300)
  await live.exec('create table meals (id serial primary key, name text)')
  await live.query("insert into meals (name) select 'meal ' || i from generate_series(1, 500) i")
  await fs.save()
}, 60_000)
afterAll(async () => {
  await live.close()
  vi.unstubAllGlobals()
})
afterEach(() => {
  phone.onChange = null
})

describe('a killed app', () => {
  it('without the second list, PGlite starts empty and says nothing (the reason for all this)', async () => {
    const left = phone.copy()
    left.write(DIR, 'state.txt', '')
    left.folder(DIR).files.delete('state.copy')
    await expect(after(left, ofPglite())).rejects.toThrow(/"?meals"? does not exist/)
  }, 60_000)

  it('has every meal, whichever step of writing the list it died at', async () => {
    const left: { at: string; phone: FakeOpfs }[] = []
    phone.onChange = (file, what) => {
      if (file.startsWith('state')) left.push({ at: `before ${what} of ${file}`, phone: phone.copy() })
    }
    await fs.save()
    phone.onChange = null
    expect(left.map(({ at }) => at)).toEqual([
      'before truncate of state.copy',
      'before write of state.copy',
      'before flush of state.copy',
      'before truncate of state.txt',
      'before write of state.txt',
      'before flush of state.txt',
    ])
    for (const killed of left) expect(await after(killed.phone), killed.at).toBe(500)
  }, 120_000)

  it('has every meal when the last line of the list is cut off', async () => {
    const left = phone.copy()
    const list = left.text(DIR, 'state.txt')
    left.write(DIR, 'state.txt', `${list}\n{"opp":"createPoolFile","ar`)
    expect(await after(left)).toBe(500)
  }, 60_000)

  it('stops, and changes nothing, when both lists are unreadable', async () => {
    const left = phone.copy()
    left.write(DIR, 'state.txt', '{"root":{"ty')
    left.write(DIR, 'state.copy', '{"ro')
    const files = inData(left).size
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
    expect(left.text(DIR, 'state.txt')).toBe('{"root":{"ty')
    expect(inData(left).size).toBe(files)
  }, 60_000)

  it('opens a database made before there was a second list', async () => {
    const left = phone.copy()
    left.folder(DIR).files.delete('state.copy')
    expect(await after(left)).toBe(500)
  }, 60_000)
})

describe('the pool of files', () => {
  /** in one transaction, where nothing can be made ready in between: twice the files that are there */
  const many = (pg: PGlite, name: string): Promise<void> =>
    pg.transaction(async (tx) => {
      for (let i = 0; i < 80; i++) await tx.exec(`create table ${name}_${i} as select ${i} as n`)
    })
  const sum = async (pg: PGlite, name: string): Promise<number> => {
    let n = 0
    for (let i = 0; i < 80; i++) n += await numberFrom(pg, `select n from ${name}_${i}`)
    return n
  }
  const total = (80 * 79) / 2

  it('PGlite ends in the middle of the statement when it is empty (the reason for all this)', async () => {
    const pg = await open(phone.copy(), ofPglite())
    await expect(many(pg, 'theirs')).rejects.toThrow()
  }, 60_000)

  it('never runs out: what does not fit waits in memory and is a file before the answer', async () => {
    const left = phone.copy()
    const files = own()
    const pg = await open(left, files)
    await many(pg, 'ours')
    expect(files.overflowed).toBeGreaterThan(20)
    const killed = left.copy()
    expect(await sum(pg, 'ours')).toBe(total)
    await pg.close()
    const again = await open(killed)
    expect(await sum(again, 'ours')).toBe(total)
    expect(await meals(again)).toBe(500)
    await again.close()
  }, 120_000)

  it('stays the same size however often tables come and go, on the disk too', async () => {
    const left = phone.copy()
    const pg = await open(left)
    const sizes: number[] = []
    for (let i = 0; i < 6; i++) {
      await many(pg, 'round')
      await pg.exec(Array.from({ length: 80 }, (_, n) => `drop table round_${n}`).join(';'))
      await pg.exec('checkpoint')
      sizes.push(inData(left).size)
    }
    const [, second = 0] = sizes
    expect(sizes.at(-1)).toBeLessThanOrEqual(second + POOL.ready)
    await pg.close()
  }, 120_000)

  it('hands out empty files only, also when the app was killed before one was emptied', async () => {
    const left = phone.copy()
    const { pool } = listOf(left)
    for (const name of pool) inData(left).set(name, { data: new Uint8Array(8192).fill(7), size: 8192 })
    const pg = await open(left)
    await many(pg, 'clean')
    expect(await sum(pg, 'clean')).toBe(total)
    await pg.close()
  }, 60_000)

  it('takes away files that no list knows', async () => {
    const left = phone.copy()
    inData(left).set('stray', { data: new Uint8Array(8), size: 8 })
    expect(await after(left)).toBe(500)
    expect(inData(left).has('stray')).toBe(false)
  }, 60_000)

  it('waits for a page on its way out, says so when it stays, and never starts with a file missing', async () => {
    const left = phone.copy()
    const names = [...inData(left).keys()]
    for (const name of [...names.slice(3, 4), ...names.slice(-1)]) {
      const slow = left.copy()
      const release = slow.hold(`${DIR}/data`, name)
      setTimeout(release, 250)
      expect(await after(slow)).toBe(500)
      const stuck = left.copy()
      stuck.hold(`${DIR}/data`, name)
      await expect(open(stuck)).rejects.toThrow(DatabaseBusy)
    }
    const [, used = ''] = /"backingFilename":"([^"]+)"/.exec(JSON.stringify(listOf(left).root)) ?? []
    expect(inData(left).has(used)).toBe(true)
    inData(left).delete(used)
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
  }, 120_000)

  it('opens a database PGlite itself wrote, killed without closing', async () => {
    const theirs = new FakeOpfs()
    const pg = await open(theirs, ofPglite())
    await pg.exec(
      "create table meals (id serial primary key, name text); insert into meals (name) select 'x' from generate_series(1, 500)",
    )
    expect(await after(theirs.copy())).toBe(500)
    await pg.close()
  }, 60_000)
})
