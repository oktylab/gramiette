import { APP } from '@/shared/config/system/app'
import { backup } from '@/shared/schemas/profile/backup'
import { PHONE_BACKUP } from '@/frontend/config/phone'
import type { PhoneBackup } from '@/frontend/schemas/phone/phoneBackup'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { callNative, codeOf, hasPlugin } from './phoneBridge'
import { phoneFileJob } from './PhoneFileJob'
import { PhoneOneAtATime } from './PhoneOneAtATime'
import { noteBackup } from './phoneSaveBackup'
import { fileNameIn, inPieces } from './phoneShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class PhoneAutoBackup {
  private readonly runs = new PhoneOneAtATime<boolean>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get isAvailable(): boolean {
    return hasPlugin('Backup')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async pickFolder(): Promise<boolean> {
    const { name } = await callNative<{ name?: string }>('Backup', 'pick')
    if (!name) return false
    storageValues.autoBackup.change({ folder: name, lastAt: null, error: null })
    return true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async setEvery(every: PhoneBackup['every']): Promise<void> {
    storageValues.autoBackup.change({ every, error: null })
    if (every !== 'off') return
    await callNative('Backup', 'forget')
    storageValues.autoBackup.change({ folder: null, lastAt: null })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async run(isAsked = false): Promise<boolean> {
    if (!this.isAvailable || !(isAsked ? storageValues.autoBackup.get().folder : this.isDue())) return false
    return this.runs.run(async () => {
      try {
        await phoneFileJob.run('backup', () => this.write())
        return true
      } catch (error) {
        const code = codeOf(error)
        const known = code === 'no_folder' ? 'folder_gone' : PHONE_BACKUP.problems.find((one) => one === code)
        storageValues.autoBackup.change({ error: { code: known ?? 'failed', at: Date.now() } })
        return false
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isDue(): boolean {
    const { every, folder, lastAt, error } = storageValues.autoBackup.get()
    if (every === 'off' || !folder) return false
    const now = Date.now()
    const since = (at: number): number => (at > now ? Infinity : now - at)
    if (error && since(error.at) < 3_600_000) return false
    return lastAt === null || since(lastAt) >= PHONE_BACKUP.waitsMs[every]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async write(): Promise<void> {
    const { keep } = storageValues.autoBackup.get()
    const { name: folder } = await callNative<{ name?: string }>('Backup', 'folder')
    if (!folder) throw Object.assign(new Error('no folder'), { code: 'folder_gone' })
    const answer = await apiEngine.fetch(backup.get.path)
    if (!answer.ok) throw new Error(`backup ${answer.status}`)
    const bytes = new Uint8Array(await answer.arrayBuffer())
    await inPieces('Backup', bytes)
    const name = fileNameIn(answer) ?? `${APP.id}-backup.tar.gz`
    const written = await callNative<{ bytes: number }>('Backup', 'finish', { name })
    if (written.bytes !== bytes.length) throw new Error('not whole')
    storageValues.autoBackup.change({ folder, lastAt: Date.now(), error: null })
    noteBackup(clockCalendar.localISO())
    await callNative('Backup', 'prune', { keep }).catch(() => null)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const phoneAutoBackup = new PhoneAutoBackup()
