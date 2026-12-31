import { APP } from '@/shared/config/system/app'
import type { DbHandle } from '@/backend/core/Database'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { AppError } from '@/shared/core/errors'
import type { BootFailure, EngineRequest, EngineResponse } from '@/shared/core/protocol'
import { backup } from '@/shared/schemas/profile/backup'
import { dayOf } from '@/shared/utils/days'
import { PHONE_DATABASE } from '@/backend/config/system/phoneDatabase'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import { json, refusal } from '@/backend/entrypoints/api/http/responses'
import { router } from '@/backend/entrypoints/api/http/Router'
import { CatalogueService } from '@/backend/services/foods/CatalogueService'
import type { TellStep } from '@/backend/database/phone/BootProgress'
import { DatabaseBusy, DatabaseDamaged } from '@/backend/database/phone/databaseErrors'
import { backupIs } from '@/backend/database/phone/packedDatabase'
import { PhoneDatabase } from '@/backend/database/phone/PhoneDatabase'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class Engine {
  private readonly database: PhoneDatabase
  private readonly running = new Map<number, AbortController>()
  private updating: AbortController | null = null
  private opened: Promise<DbHandle>
  private isRestoring = false
  private readonly tellPacking: (done: number) => void

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(tell: TellStep, tellPacking: (done: number) => void) {
    this.tellPacking = tellPacking
    const { checkedShare } = PHONE_DATABASE
    this.database = new PhoneDatabase((step, done) => {
      if (this.isRestoring) tellPacking(checkedShare + (1 - checkedShare) * done)
      else tell(step, done)
    })
    this.opened = this.database.open()
    openDatabase.set(this.opened)
    this.updateCatalogue()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async bootFailure(): Promise<{ code: BootFailure; message: string } | null> {
    try {
      await this.opened
      return null
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (error instanceof DatabaseDamaged) return { code: 'damaged', message }
      return { code: error instanceof DatabaseBusy ? 'busy' : 'other', message }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async answer(request: EngineRequest): Promise<EngineResponse> {
    const abort = new AbortController()
    this.running.set(request.id, abort)
    const response = await this.respond(request, abort.signal).catch(refusal)
    this.running.delete(request.id)
    const body = response.body ? await response.arrayBuffer() : null
    return { id: request.id, status: response.status, headers: [...response.headers.entries()], body }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  abort(id: number): void {
    this.running.get(id)?.abort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private respond({ url: path, method, headers, body }: EngineRequest, signal: AbortSignal): Promise<Response> {
    const url = new URL(path, self.location.origin)
    const isAsked = (one: EndpointSpec): boolean => method === one.method && url.pathname === one.path
    if (isAsked(backup.get)) return this.backup()
    if (isAsked(backup.restore)) return this.restore(body)
    return router.answer(new Request(url, { method, headers, body: method === 'GET' ? null : body, signal }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async backup(): Promise<Response> {
    return new Response(await this.database.backup(this.tellPacking), {
      headers: {
        'content-type': 'application/gzip',
        'content-disposition': `attachment; filename="${APP.id}-backup-${dayOf(new Date())}.tar.gz"`,
      },
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async restore(body: ArrayBuffer | null): Promise<Response> {
    const file = new Blob(body ? [body] : [])
    const { checkedShare } = PHONE_DATABASE
    const is = await backupIs(file, (done) => this.tellPacking(checkedShare * done))
    if (is === 'older') throw new AppError('older_version', `That backup comes from an older version of ${APP.name}`)
    if (is === 'other') throw new AppError('not_a_backup', `That file is not a ${APP.name} backup`)
    this.tellPacking(checkedShare)
    this.isRestoring = true
    const old = this.opened
    this.updating?.abort()
    this.opened = this.database.restore(file)
    openDatabase.set(this.opened.catch(() => old))
    try {
      await this.opened
    } catch (error) {
      this.opened = old
      throw error
    } finally {
      this.isRestoring = false
      this.updateCatalogue()
    }
    return json({ ok: true })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private updateCatalogue(): void {
    this.updating?.abort()
    const { signal } = (this.updating = new AbortController())
    openDatabase
      .scope()
      .then((scope) => scope.use(CatalogueService).change(signal))
      .catch((error: unknown) => {
        if (!signal.aborted) console.error('catalogue:', error)
      })
  }
}
