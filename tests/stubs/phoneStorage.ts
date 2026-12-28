import { vi } from 'vitest'
import { fakeIndexedDb } from './indexedDb'
import { FakeOpfs } from './opfs'

/** all that is left of the app when it is killed */
export interface PhoneStorage {
  opfs: FakeOpfs
  /** what lies in IndexedDB, by name */
  marks: Map<string, unknown>
}

export const emptyStorage = (): PhoneStorage => ({ opfs: new FakeOpfs(), marks: new Map() })
export const copyOf = ({ opfs, marks }: PhoneStorage): PhoneStorage => ({ opfs: opfs.copy(), marks: new Map(marks) })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubStorage({ opfs, marks }: PhoneStorage): void {
  vi.stubGlobal('navigator', opfs.navigator)
  vi.stubGlobal('indexedDB', fakeIndexedDb(marks))
  vi.stubGlobal('FileSystemFileHandle', { prototype: { createSyncAccessHandle: () => undefined } })
}
