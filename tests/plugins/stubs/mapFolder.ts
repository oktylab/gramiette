import { vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedFolder {
  files: Map<string, Uint8Array<ArrayBuffer>>
  isFull: boolean
  asked: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubMapFolder(): StubbedFolder {
  const stubbed: StubbedFolder = { files: new Map(), isFull: false, asked: [] }
  const { files } = stubbed
  const notThere = (): DOMException => new DOMException('no such file', 'NotFoundError')
  const fileOf = (name: string): object => ({
    getFile: async () => {
      const bytes = files.get(name)
      if (!bytes) throw notThere()
      return new Blob([bytes])
    },
    createWritable: async () => {
      let written = new Uint8Array()
      return {
        write: async (bytes: Uint8Array<ArrayBuffer>) => {
          if (stubbed.isFull) throw new DOMException('no room', 'QuotaExceededError')
          written = bytes.slice()
        },
        close: async () => void files.set(name, written),
      }
    },
  })
  const folder = {
    getFileHandle: async (name: string, { create = false } = {}) => {
      stubbed.asked.push(name)
      if (!create && !files.has(name)) throw notThere()
      return fileOf(name)
    },
    keys: async function* () {
      yield* files.keys()
    },
    removeEntry: async (name: string) => {
      if (!files.delete(name)) throw notThere()
    },
  }
  const root = { getDirectoryHandle: async () => folder, removeEntry: async () => files.clear() }
  vi.stubGlobal('navigator', { storage: { getDirectory: async () => root }, hardwareConcurrency: 4, onLine: true })
  return stubbed
}
