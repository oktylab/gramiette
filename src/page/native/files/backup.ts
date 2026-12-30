import { APP } from '@/config/app'
import { engine } from '@/page/api/engine'
import { refusedFrom } from '@/page/api/request'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { fileJob } from './FileJob'
import { saveFromApi } from './saveFile'

const LAST_KEY = 'app-backup-at'
// Long enough to read that it worked.
const RESTART_AFTER_MS = 900

export const BACKUP_TYPES = '.gz,.tgz,application/gzip,application/x-gzip,application/octet-stream'

export const lastBackup = (): string | null => phoneStorage.get(LAST_KEY)

export const noteBackup = (today: string): void => phoneStorage.set(LAST_KEY, today)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function saveBackup(today: string): Promise<void> {
  await fileJob.run('backup', () => saveFromApi('/api/v1/backup', `${APP.file}-backup.tar.gz`))
  noteBackup(today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Replaces everything on this phone. Any other file is refused with `not_a_backup`.
export async function restoreBackup(file: File): Promise<void> {
  const headers = { 'content-type': 'application/gzip' }
  const answer = await fileJob.run('restore', () =>
    engine.fetch('/api/v1/backup', { method: 'POST', body: file, headers }),
  )
  if (!answer.ok) throw await refusedFrom(answer)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every screen holds data that was just replaced, so the app starts over.
export function restart(): void {
  setTimeout(() => window.location.replace('/'), RESTART_AFTER_MS)
}
