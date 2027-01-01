import { LOG_BROWSER, LOG_FILE, LOG_PIECE_MS } from '@/frontend/config/log'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { keepFile, type PhoneFile } from '@/frontend/services/phone/phoneShare'
import type { LogPart, LogPiece, LogPlaces } from './logPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Key = [at: number, count: number, bytes: number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class LogBrowserPlaces implements LogPlaces {
  private opened: Promise<IDBDatabase> | null = null
  private readonly followers = new Set<(lines: string) => void>()
  private count = 0

  readonly add = async (lines: string): Promise<void> => {
    this.count += 1
    const key: Key = [Date.now(), this.count, new Blob([lines]).size]
    for (const hear of this.followers) hear(lines)
    await this.ask('readwrite', (store) => store.put(lines, key))
  }

  readonly follow = (hear: (lines: string) => void): (() => void) => {
    let isOver = false
    void this.tail().then((lines) => {
      if (isOver) return
      hear(lines)
      this.followers.add(hear)
    })
    return () => {
      isOver = true
      this.followers.delete(hear)
    }
  }

  readonly pieces = async (): Promise<LogPiece[]> => {
    const pieces = new Map<number, number>()
    for (const [at, , bytes] of await this.keys()) {
      const piece = Math.floor(at / LOG_PIECE_MS) * LOG_PIECE_MS
      pieces.set(piece, (pieces.get(piece) ?? 0) + bytes)
    }
    return [...pieces].map(([at, bytes]) => ({ at, bytes, written: bytes, packed: 0 }))
  }

  readonly make = async ({ name, head, from, to }: LogPart): Promise<PhoneFile> => {
    const lines = await this.ask('readonly', (store) => store.getAll(IDBKeyRange.bound([from], [to])))
    const packed = new Blob([`${head}\n`, ...lines.map(String)]).stream().pipeThrough(new CompressionStream('gzip'))
    return keepFile({ name, content: new Blob([await new Response(packed).arrayBuffer()], { type: LOG_FILE.mime }) })
  }

  readonly remove = async ({ from, to }: UiSpan): Promise<void> =>
    void (await this.ask('readwrite', (store) => store.delete(IDBKeyRange.bound([from], [to]))))

  readonly forget = async (): Promise<void> => void (await this.ask('readwrite', (store) => store.clear()))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async tail(): Promise<string> {
    const keys = await this.keys()
    const first = keys.at(-LOG_BROWSER.tail) ?? keys[0]
    if (!first) return ''
    return (await this.ask('readonly', (store) => store.getAll(IDBKeyRange.lowerBound(first)))).join('')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async letOldestGo(store: IDBObjectStore): Promise<void> {
    let bytes = 0
    for (const key of this.keysIn(await this.answerTo(store.getAllKeys())).toReversed()) {
      bytes += key[2]
      if (bytes <= LOG_BROWSER.fullBytes) continue
      await this.answerTo(store.delete(IDBKeyRange.upperBound(key)))
      return
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async keys(): Promise<Key[]> {
    return this.keysIn(await this.ask('readonly', (store) => store.getAllKeys()))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private keysIn(keys: IDBValidKey[]): Key[] {
    return keys.map((key) => {
      const [at, count, bytes] = Array.isArray(key) ? key.map(Number) : []
      return [at ?? 0, count ?? 0, bytes ?? 0]
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    this.opened ??= this.open().catch((error: unknown) => {
      this.opened = null
      throw error
    })
    const transaction = (await this.opened).transaction(LOG_BROWSER.store, mode)
    return this.answerTo(work(transaction.objectStore(LOG_BROWSER.store)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async open(): Promise<IDBDatabase> {
    const asked = indexedDB.open(LOG_BROWSER.database, 1)
    asked.onupgradeneeded = () => asked.result.createObjectStore(LOG_BROWSER.store)
    const opened = await this.answerTo(asked)
    await this.letOldestGo(opened.transaction(LOG_BROWSER.store, 'readwrite').objectStore(LOG_BROWSER.store))
    return opened
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private answerTo<T>(asked: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      asked.onsuccess = () => resolve(asked.result)
      asked.onerror = () => reject(asked.error ?? new Error('the logs cannot be opened'))
    })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const logBrowserPlaces = new LogBrowserPlaces()
