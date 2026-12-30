import { APP } from '@/config/app'
import { engine } from '@/page/api/engine'
import { refusedFrom } from '@/page/api/request'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { LAST_KEY, noteBackup } from './autoBackup'
import { fileJob } from './FileJob'
import { saveFromApi } from './share'

const RESTART_AFTER_MS = 900

export const BACKUP_TYPES = '.gz,.tgz,application/gzip,application/x-gzip,application/octet-stream'

export const lastBackup = (): string | null => phoneStorage.get(LAST_KEY)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function saveBackup(today: string): Promise<void> {
  await fileJob.run('backup', () => saveFromApi('/api/v1/backup', `${APP.file}-backup.tar.gz`))
  noteBackup(today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function restoreBackup(file: File): Promise<void> {
  const headers = { 'content-type': 'application/gzip' }
  const answer = await fileJob.run('restore', () =>
    engine.fetch('/api/v1/backup', { method: 'POST', body: file, headers }),
  )
  if (!answer.ok) throw await refusedFrom(answer)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function restart(): void {
  setTimeout(() => window.location.replace('/'), RESTART_AFTER_MS)
}
