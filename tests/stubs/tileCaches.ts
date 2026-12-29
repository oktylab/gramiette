import { vi } from 'vitest'

// Stands in for the caches of a browser, which keep whole answers by their address, the oldest first.
export function stubCaches(): Map<string, Map<string, Response>> {
  const all = new Map<string, Map<string, Response>>()
  const addressOf = (key: string | Request): string => (typeof key === 'string' ? key : key.url)
  vi.stubGlobal('caches', {
    open: (name: string) => {
      const kept = all.get(name) ?? new Map<string, Response>()
      all.set(name, kept)
      return Promise.resolve({
        match: (key: string) => Promise.resolve(kept.get(key)?.clone()),
        put: (key: string, answer: Response) => Promise.resolve(void kept.set(key, answer)),
        keys: () => Promise.resolve([...kept.keys()].map((url) => ({ url }))),
        delete: (key: string | Request) => Promise.resolve(kept.delete(addressOf(key))),
      })
    },
    delete: (name: string) => Promise.resolve(all.delete(name)),
  })
  return all
}
