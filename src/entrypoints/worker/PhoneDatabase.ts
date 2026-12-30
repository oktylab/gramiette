import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import type { Db, DbHandle } from '@/core/Database'
import { Scope, Shared } from '@/core/Scope'
import { OlderActivityService } from '@/services/activity/OlderActivityService'
import { OlderSettingsService } from '@/services/profile/OlderSettingsService'
import { BootProgress, type TellStep } from './BootProgress'
import { DatabaseBusy, DatabaseDamaged } from './databaseErrors'
import { DatabaseFolders } from './DatabaseFolders'
import { migrate } from './migrate'
import { hasFoods } from './packedDatabase'
import { prepare, START_PARAMS } from './postgres'
import { SafeOpfsFS } from './SafeOpfsFS'
import { pg_trgm } from './searchExtension'
import { zipped } from './zipped'

const PATIENCE_MS = 30_000

// A database with the catalogue is about 1,050 files.
const POOL = { first: 1250, ready: 150 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class PhoneDatabase {
  private readonly folders = new DatabaseFolders()
  private readonly progress: BootProgress
  private current: PGlite | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(tell: TellStep) {
    this.progress = new BootProgress(tell)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async open(): Promise<DbHandle> {
    this.progress.at('opening', 0.05)
    const folder = await this.folders.newestWhole()
    if (folder) {
      const opened = await this.openIn(folder)
      await this.folders.tidy(folder)
      return opened
    }
    // the first start: the food tables come as a ready-made database, so nothing is imported on the phone
    this.progress.at('catalogue', 0.05)
    const shipped = await fetch(new URL('./seed.bundle', import.meta.url))
    if (!shipped.ok) throw new Error('the food catalogue is missing from this app')
    return this.unpack(await shipped.blob())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Everything on this phone as one file: the database's data directory, packed.
  async backup(tell: (done: number) => void): Promise<Blob> {
    if (!this.current) throw new Error('the database is not open')
    await this.current.exec('CHECKPOINT')
    // PGlite would make it smaller in one go, and every screen would wait for that
    return zipped(await this.current.dumpDataDir('none'), tell)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Of a file that isBackup() accepted. If that fails, the old database stays.
  async restore(file: Blob): Promise<DbHandle> {
    const before = this.current
    const opened = await this.unpack(file)
    await before?.close().catch(() => undefined)
    // its files were still open when the new one was ready
    await this.folders.keepNewest()
    return opened
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async unpack(packed: Blob): Promise<DbHandle> {
    const folder = await this.folders.next()
    const opened = await this.openIn(folder, packed).catch(async (error: unknown) => {
      await this.folders.remove(folder)
      throw error
    })
    await this.folders.finished()
    return opened
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async openIn(folder: string, packed?: Blob): Promise<DbHandle> {
    const files = this.folders.store === 'opfs' ? this.filesOf(folder, packed !== undefined) : null
    const client = new PGlite({
      ...(files ? { fs: files } : { dataDir: `idb://${folder}` }),
      extensions: { pg_trgm },
      startParams: START_PARAMS,
      ...(packed && { loadDataDir: packed }),
    })
    const close = async (): Promise<void> => {
      if (this.current === client) this.current = null
      await client.close()
    }
    try {
      // unpacking takes as long as the phone needs
      await (packed ? client.waitReady : this.ready(client))
      await prepare(client)
      const db = drizzle(client)
      this.progress.at('migrating', 0.9)
      await migrate(db)
      await this.convert(db)
      // every database of this app starts with the catalogue in it: one without was made up on the spot because the
      // real one could not be found
      if (!(await hasFoods(client))) throw new DatabaseDamaged('The database on this phone is empty')
      // the old database goes next, so this one has to be on the disk
      if (packed) await files?.save()
      this.current = client
      this.progress.at('ready', 1)
      return { db, close }
    } catch (error) {
      if (client.ready) await close().catch(() => undefined)
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What SQL cannot work out. It never keeps the diary shut: what fails is tried again at the next start.
  private async convert(db: Db): Promise<void> {
    const scope = new Scope(db, new Shared())
    const report = (error: unknown): void => console.error('conversion:', error)
    await scope.use(OlderSettingsService).convert().catch(report)
    await scope.use(OlderActivityService).convert().catch(report)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private filesOf(folder: string, isNew: boolean): SafeOpfsFS {
    const files = new SafeOpfsFS(folder, POOL)
    // the first start: files made ready, then filled; every other: the files there are, opened
    files.onReady = isNew ? this.progress.part('catalogue', 0.15, 0.4) : this.progress.part('opening', 0.1, 0.6)
    if (isNew) files.onFilled = this.progress.part('catalogue', 0.4, 0.85)
    return files
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ready(client: PGlite): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined
    // the fallback store waits for ever when another worker has the files (PGlite's issue 1301)
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new DatabaseBusy('The database does not open. Close the app and open it again.'))
      }, PATIENCE_MS)
    })
    await Promise.race([client.waitReady, late]).finally(() => {
      clearTimeout(timer)
    })
  }
}
