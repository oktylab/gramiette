type Handler = (() => void) | null
interface FakeRequest {
  result: unknown
  onsuccess: Handler
  onerror: Handler
  onupgradeneeded: Handler
}
interface FakeTransaction {
  objectStore: () => object
  oncomplete: Handler
  onerror: Handler
  onabort: Handler
}
interface FakeIndexedDb {
  databases: () => Promise<{ name?: string }[]>
  open: () => FakeRequest
}

/**
 * A browser's IndexedDB in memory, as far as src/clients/PhoneFiles.ts uses it: one store of values by name.
 * For vi.stubGlobal('indexedDB', …); `files` is what is in it.
 */
export function fakeIndexedDb(files: Map<string, unknown>): FakeIndexedDb {
  const request = (result: unknown): FakeRequest => ({
    result,
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  })
  const store = {
    put: (value: unknown, name: string) => {
      files.set(name, value)
      return request(undefined)
    },
    get: (name: string) => request(files.get(name)),
    clear: () => request(files.clear()),
  }
  const database = {
    createObjectStore: () => store,
    transaction: () => {
      const transaction: FakeTransaction = {
        objectStore: () => store,
        oncomplete: null,
        onerror: null,
        onabort: null,
      }
      queueMicrotask(() => transaction.oncomplete?.())
      return transaction
    },
  }
  return {
    databases: () => Promise.resolve([]),
    open: () => {
      const opening = request(database)
      queueMicrotask(() => {
        opening.onupgradeneeded?.()
        opening.onsuccess?.()
      })
      return opening
    },
  }
}
