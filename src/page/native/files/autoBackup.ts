import { z } from 'zod'
import { APP } from '@/config/app'
import { HOUR_MS } from '@/domain/days'
import { engine } from '@/page/api/engine'
import { localISO } from '@/page/format/days'
import { callNative, codeOf, hasPlugin } from '@/page/native/bridge'
import { OneAtATime } from '@/page/native/OneAtATime'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { StoredValue } from '@/page/storage/StoredValue'
import { fileJob } from './FileJob'
import { fileNameIn, inPieces } from './share'

const CODES = ['folder_gone', 'full', 'failed'] as const

export type AutoBackup = z.infer<typeof AutoBackup>

export const BACKUP_EVERY = ['off', 'daily', 'weekly'] as const

const AutoBackup = z.object({
  every: z.enum(BACKUP_EVERY).default('off'),
  keep: z.number().int().min(1).max(365).default(7),
  folder: z.string().nullable().default(null),
  lastAt: z.number().nullable().default(null),
  error: z
    .object({ code: z.enum(CODES), at: z.number() })
    .nullable()
    .default(null),
})

export const kept = new StoredValue('app-auto-backup', AutoBackup)

export const autoBackup = kept.get

const WAITS: Record<(typeof BACKUP_EVERY)[number], number> = {
  off: Infinity,
  daily: 22 * HOUR_MS,
  weekly: 7 * 24 * HOUR_MS - 2 * HOUR_MS,
}

const RETRY_AFTER = HOUR_MS

export const LAST_KEY = 'app-backup-at'

const backups = new OneAtATime<boolean>()

export const autoBackupAvailable = (): boolean => hasPlugin('Backup')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function backupDue({ every, folder, lastAt, error }: AutoBackup, now = Date.now()): boolean {
  if (every === 'off' || !folder) return false
  const since = (at: number): number => (at > now ? Infinity : now - at)
  if (error && since(error.at) < RETRY_AFTER) return false
  return lastAt === null || since(lastAt) >= WAITS[every]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function pickBackupFolder(): Promise<boolean> {
  const { name } = await callNative<{ name?: string }>('Backup', 'pick')
  if (!name) return false
  kept.change({ folder: name, lastAt: null, error: null })
  return true
}

export const setBackupKeep = (keep: number): void => kept.change({ keep })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function setBackupEvery(every: AutoBackup['every']): Promise<void> {
  kept.change({ every, error: null })
  if (every !== 'off') return
  await callNative('Backup', 'forget')
  kept.change({ folder: null, lastAt: null })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function runAutoBackup(now = false): Promise<boolean> {
  const { keep, folder } = kept.get()
  if (!autoBackupAvailable() || !(now ? folder : backupDue(kept.get()))) return false
  return backups.run(async () => {
    try {
      await fileJob.run('backup', () => write(keep))
      return true
    } catch (error) {
      const code = codeOf(error)
      const known = code === 'no_folder' ? 'folder_gone' : CODES.find((one) => one === code)
      kept.change({ error: { code: known ?? 'failed', at: Date.now() } })
      return false
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function write(keep: number): Promise<void> {
  const { name: folder } = await callNative<{ name?: string }>('Backup', 'folder')
  if (!folder) throw Object.assign(new Error('no folder'), { code: 'folder_gone' })
  const answer = await engine.fetch('/api/v1/backup')
  if (!answer.ok) throw new Error(`backup ${answer.status}`)
  const bytes = new Uint8Array(await answer.arrayBuffer())
  await inPieces('Backup', bytes)
  const name = fileNameIn(answer) ?? `${APP.file}-backup.tar.gz`
  const written = await callNative<{ bytes: number }>('Backup', 'finish', { name })
  if (written.bytes !== bytes.length) throw new Error('not whole')
  kept.change({ folder, lastAt: Date.now(), error: null })
  noteBackup(localISO())
  await callNative('Backup', 'prune', { keep }).catch(() => null)
}

export const noteBackup = (today: string): void => phoneStorage.set(LAST_KEY, today)
