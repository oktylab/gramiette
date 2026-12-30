import { z } from 'zod'
import { APP } from '@/config/app'
import { HOUR_MS } from '@/domain/days'
import { engine } from '@/page/api/engine'
import { localISO } from '@/page/format/days'
import { StoredValue } from '@/page/storage/StoredValue'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { noteBackup } from './backup'
import { callNative, codeOf, hasPlugin } from '@/page/native/native'
import { OneAtATime } from '@/page/native/OneAtATime'
import { base64, fileNameIn } from './saveFile'

export const BACKUP_EVERY = ['off', 'daily', 'weekly'] as const
// A little under a day and a week, so that it does not move later each time.
const WAITS: Record<(typeof BACKUP_EVERY)[number], number> = {
  off: Infinity,
  daily: 22 * HOUR_MS,
  weekly: 7 * 24 * HOUR_MS - 2 * HOUR_MS,
}
const RETRY_AFTER = HOUR_MS
// Bytes, a multiple of 3, so that the pieces together are one base64 text.
const PIECE = 3 * 256 * 1024
// folder_gone: deleted, on a card that is out, or no longer allowed. full: no space. failed: anything else.
const CODES = ['folder_gone', 'full', 'failed'] as const

export const KEEP_CHOICES = [3, 7, 14, 30]

const AutoBackup = z.object({
  every: z.enum(BACKUP_EVERY).default('off'),
  /** how many stay in the folder */
  keep: z.number().int().min(1).max(365).default(7),
  folder: z.string().nullable().default(null),
  /** ms; the last one that is whole in the folder */
  lastAt: z.number().nullable().default(null),
  /** the last try, when it failed; a backup that works clears it */
  error: z
    .object({ code: z.enum(CODES), at: z.number() })
    .nullable()
    .default(null),
})
export type AutoBackup = z.infer<typeof AutoBackup>

const kept = new StoredValue('app-auto-backup', AutoBackup)
const backups = new OneAtATime<boolean>()

export const autoBackupAvailable = (): boolean => hasPlugin('Backup')
export const autoBackup = kept.get
export const useAutoBackup = (): AutoBackup => useStoredValue(kept)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useBackupProblem(): NonNullable<AutoBackup['error']>['code'] | null {
  const { every, error } = useAutoBackup()
  return every === 'off' ? null : (error?.code ?? null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function backupDue({ every, folder, lastAt, error }: AutoBackup, now = Date.now()): boolean {
  if (every === 'off' || !folder) return false
  // a clock that was set back must not stop the backups until it catches up
  const since = (at: number): number => (at > now ? Infinity : now - at)
  if (error && since(error.at) < RETRY_AFTER) return false
  return lastAt === null || since(lastAt) >= WAITS[every]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Opens Android's folder picker; false when it was closed without a choice.
export async function pickBackupFolder(): Promise<boolean> {
  const { name } = await callNative<{ name?: string }>('Backup', 'pick')
  if (!name) return false
  kept.change({ folder: name, lastAt: null, error: null })
  return true
}

export const setBackupKeep = (keep: number): void => kept.change({ keep })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Off gives the permission for the folder back; the backups in it stay.
export async function setBackupEvery(every: AutoBackup['every']): Promise<void> {
  kept.change({ every, error: null })
  if (every !== 'off') return
  await callNative('Backup', 'forget')
  kept.change({ folder: null, lastAt: null })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// True when a backup was written. A failure is kept for the screens and never thrown.
export async function runAutoBackup(now = false): Promise<boolean> {
  const { keep, folder } = kept.get()
  if (!autoBackupAvailable() || !(now ? folder : backupDue(kept.get()))) return false
  return backups.run(async () => {
    try {
      await write(keep)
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
  // the folder first: it is quick to ask, and a gone one needs no backup made
  const { name: folder } = await callNative<{ name?: string }>('Backup', 'folder')
  if (!folder) throw Object.assign(new Error('no folder'), { code: 'folder_gone' })
  const answer = await engine.fetch('/api/v1/backup')
  if (!answer.ok) throw new Error(`backup ${answer.status}`)
  const bytes = new Uint8Array(await answer.arrayBuffer())
  await callNative('Backup', 'begin')
  for (let at = 0; at < bytes.length; at += PIECE) {
    await callNative('Backup', 'append', { data: base64(bytes.subarray(at, at + PIECE)) })
  }
  const name = fileNameIn(answer) ?? `${APP.file}-backup.tar.gz`
  const written = await callNative<{ bytes: number }>('Backup', 'finish', { name })
  if (written.bytes !== bytes.length) throw new Error('not whole')
  kept.change({ folder, lastAt: Date.now(), error: null })
  noteBackup(localISO())
  // only now: an old backup never goes before a new one is there
  await callNative('Backup', 'prune', { keep }).catch(() => null)
}
