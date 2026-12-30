import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import type { Db, DbHandle } from '@/core/Database'
import { Scope } from '@/core/Scope'
import { Shared } from '@/core/Shared'
import { OlderActivityService } from '@/services/activity/OlderActivityService'
import { OlderSettingsService } from '@/services/profile/OlderSettingsService'
import { BootProgress, type TellStep } from './BootProgress'
import { DatabaseBusy, DatabaseDamaged } from './databaseErrors'
import { DatabaseFolders } from './DatabaseFolders'
import { migrate } from './migrate'
import { hasFoods, zipped } from './packedDatabase'
import { pg_trgm, prepare, START_PARAMS } from './postgres'
import { SafeOpfsFS } from './SafeOpfsFS'

const PATIENCE_MS = 30_000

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
    this.progress.at('catalogue', 0.05)
    const shipped = await fetch(new URL('./seed.bundle', import.meta.url))
    if (!shipped.ok) throw new Error('the food catalogue is missing from this app')
    return this.unpack(await shipped.blob())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async backup(tell: (done: number) => void): Promise<Blob> {
    if (!this.current) throw new Error('the database is not open')
    await this.current.exec('CHECKPOINT')
    return zipped(await this.current.dumpDataDir('none'), tell)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async restore(file: Blob): Promise<DbHandle> {
    const before = this.current
    const opened = await this.unpack(file)
    await before?.close().catch(() => undefined)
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
      await (packed ? client.waitReady : this.ready(client))
      await prepare(client)
      const db = drizzle(client)
      this.progress.at('migrating', 0.9)
      await migrate(db)
      await this.convert(db)
      if (!(await hasFoods(client))) throw new DatabaseDamaged('The database on this phone is empty')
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
    files.onReady = isNew ? this.progress.part('catalogue', 0.15, 0.4) : this.progress.part('opening', 0.1, 0.6)
    if (isNew) files.onFilled = this.progress.part('catalogue', 0.4, 0.85)
    return files
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ready(client: PGlite): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined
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
