import { APP } from '@/config/app'
import type { DbHandle } from '@/core/Database'
import { AppError } from '@/core/errors'
import type { BootFailure, EngineRequest, EngineResponse } from '@/core/protocol'
import { dayOf } from '@/domain/days'
import { openScope, setDb } from '@/entrypoints/api/database'
import { json, refusal } from '@/entrypoints/api/http'
import { answerRequest } from '@/entrypoints/api/router'
import { CatalogueService } from '@/services/foods/CatalogueService'
import type { TellStep } from './BootProgress'
import { DatabaseBusy, DatabaseDamaged } from './databaseErrors'
import { isBackup } from './packedDatabase'
import { PhoneDatabase } from './PhoneDatabase'

const BACKUP = '/api/v1/backup'

const CHECKED = 0.4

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
    this.database = new PhoneDatabase((step, done) => {
      if (this.isRestoring) tellPacking(CHECKED + (1 - CHECKED) * done)
      else tell(step, done)
    })
    this.opened = this.database.open()
    setDb(this.opened)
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
    if (url.pathname === BACKUP && method === 'GET') return this.backup()
    if (url.pathname === BACKUP && method === 'POST') return this.restore(body)
    return answerRequest(new Request(url, { method, headers, body: method === 'GET' ? null : body, signal }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async backup(): Promise<Response> {
    return new Response(await this.database.backup(this.tellPacking), {
      headers: {
        'content-type': 'application/gzip',
        'content-disposition': `attachment; filename="${APP.file}-backup-${dayOf(new Date())}.tar.gz"`,
      },
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async restore(body: ArrayBuffer | null): Promise<Response> {
    const file = new Blob(body ? [body] : [])
    if (!(await isBackup(file, (done) => this.tellPacking(CHECKED * done))))
      throw new AppError('not_a_backup', `That file is not a ${APP.name} backup`)
    this.tellPacking(CHECKED)
    this.isRestoring = true
    const old = this.opened
    this.updating?.abort()
    this.opened = this.database.restore(file)
    setDb(this.opened.catch(() => old))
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
    openScope()
      .then((scope) => scope.use(CatalogueService).update(signal))
      .catch((error: unknown) => {
        if (!signal.aborted) console.error('catalogue:', error)
      })
  }
}
