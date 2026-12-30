import { DatabaseBusy } from './databaseErrors'

const RETRY_MS = 100

export interface SyncFile {
  getSize(): number
  read(into: Uint8Array, options: { at: number }): number
  write(from: Uint8Array, options: { at: number }): number
  truncate(size: number): void
  flush(): void
  close(): void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function openFile(
  dir: FileSystemDirectoryHandle,
  name: string,
  { create, until }: { create: boolean; until: number },
): Promise<SyncFile> {
  const file = await dir.getFileHandle(name, { create })
  for (;;) {
    try {
      return await file.createSyncAccessHandle()
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'NoModificationAllowedError') throw error
      if (Date.now() > until) throw new DatabaseBusy('The database does not open. Close the app and open it again.')
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readText(file: SyncFile): string {
  const bytes = new Uint8Array(file.getSize())
  file.read(bytes, { at: 0 })
  return new TextDecoder().decode(bytes)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function writeText(file: SyncFile, text: string): void {
  file.truncate(0)
  file.write(new TextEncoder().encode(text), { at: 0 })
  file.flush()
}
