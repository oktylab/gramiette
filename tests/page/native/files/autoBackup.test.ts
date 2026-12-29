import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { type PhoneCall, refuse, stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

/**
 * `bytes`: the file the engine hands over; `whole(call)`: how a phone answers that keeps all of it; `phone`: such a one;
 * `backup`: the module as it is after a start of the app; `chooseDaily()`: a folder and a backup each day, and nothing
 * asked yet; `later(hours)`: moves the clock
 */
const it = base
  // more than two of the pieces it is written in
  .extend('bytes', () => new Uint8Array(2_000_000).map((_, index) => index % 251))
  .extend('whole', ({ bytes }) => ({ method }: PhoneCall): unknown => {
    if (method === 'pick' || method === 'folder') return { name: 'Backups' }
    return method === 'finish' ? { bytes: bytes.length } : {}
  })
  .extend('phone', { auto: true }, ({ bytes, whole }) => {
    const headers = { 'content-disposition': 'attachment; filename="portion-2026-12-28.tar.gz"' }
    stubWorker().answers(new Response(bytes, { headers }))
    const phone = stubPhone('Backup')
    phone.answers(whole)
    return phone
  })
  .extend('backup', () => {
    vi.resetModules()
    return import('@/page/native/files/autoBackup')
  })
  .extend('chooseDaily', ({ phone, backup }) => async (): Promise<void> => {
    await backup.pickBackupFolder()
    await backup.setBackupEvery('daily')
    phone.calls.length = 0
  })
  .extend('later', () => (hours: number): void => {
    vi.advanceTimersByTime(hours * 3_600_000)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('autoBackup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is off until a folder and a rhythm are chosen', async ({ backup }) => {
    expect(await backup.runAutoBackup()).toBe(false)
    await backup.setBackupEvery('daily')
    expect(await backup.runAutoBackup()).toBe(false)
    await backup.pickBackupFolder()
    expect(await backup.runAutoBackup()).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes the whole file in pieces, and deletes old ones only after that', async ({
    bytes,
    phone,
    backup,
    chooseDaily,
  }) => {
    await chooseDaily()
    await backup.runAutoBackup()
    expect(phone.methods()).toEqual(['folder', 'begin', 'append', 'append', 'append', 'finish', 'prune'])
    const pieces = phone.calls.flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
    const written = Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
    expect(written.equals(Buffer.from(bytes))).toBe(true)
    expect(phone.calls.slice(-2).map(({ options }) => options)).toEqual([
      { name: 'portion-2026-12-28.tar.gz' },
      { keep: 7 },
    ])
    expect(phone.stored.get('app-backup-at')).toBe('2026-12-28')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes back a day or a week later, not before', async ({ backup, chooseDaily, later }) => {
    await chooseDaily()
    await backup.runAutoBackup()
    later(12)
    expect(await backup.runAutoBackup()).toBe(false)
    later(11)
    expect(await backup.runAutoBackup()).toBe(true)
    await backup.setBackupEvery('weekly')
    later(6 * 24)
    expect(await backup.runAutoBackup()).toBe(false)
    later(24)
    expect(await backup.runAutoBackup()).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the failure for the screens, deletes nothing, and tries again an hour later', async ({
    whole,
    phone,
    backup,
    chooseDaily,
    later,
  }) => {
    await chooseDaily()
    phone.answers((call) => (call.method === 'folder' ? refuse('folder_gone') : whole(call)))
    expect(await backup.runAutoBackup()).toBe(false)
    expect(phone.methods()).toEqual(['folder'])
    expect(backup.autoBackup()).toMatchObject({ lastAt: null, error: { code: 'folder_gone' } })
    phone.answers(whole)
    expect(await backup.runAutoBackup()).toBe(false)
    later(1)
    expect(await backup.runAutoBackup()).toBe(true)
    expect(backup.autoBackup().error).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { write: 'on a full phone', finish: () => refuse('full'), code: 'full' },
    { write: 'that came out short', finish: () => ({ bytes: 5 }), code: 'failed' },
  ])('counts a write $write as failed', async ({ finish, code }, { whole, phone, backup }) => {
    await backup.pickBackupFolder()
    phone.answers((call) => (call.method === 'finish' ? finish() : whole(call)))
    expect(await backup.runAutoBackup(true)).toBe(false)
    expect(phone.methods()).not.toContain('prune')
    expect(backup.autoBackup().error?.code).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on after the clock was set back', ({ backup }) => {
    const ahead = new Date(2026, 11, 28, 10).getTime()
    expect(backup.backupDue({ ...backup.autoBackup(), every: 'daily', folder: 'x', lastAt: ahead })).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the folder back when it is switched off', async ({ phone, backup, chooseDaily }) => {
    await chooseDaily()
    await backup.setBackupEvery('off')
    expect(phone.methods()).toEqual(['forget'])
    expect(backup.autoBackup()).toMatchObject({ every: 'off', folder: null })
  })
})
