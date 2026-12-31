import { beforeEach, describe, expect, vi } from 'vitest'
import { it as base } from '../../../plugins/it/handedOver'
import { type PhoneCall, refuse, stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('whole', ({ bytes }) => ({ method }: PhoneCall): unknown => {
    if (method === 'pick' || method === 'folder') return { name: 'Backups' }
    return method === 'finish' ? { bytes: bytes.length } : {}
  })
  .extend('phone', { auto: true }, ({ bytes, whole }) => {
    const headers = { 'content-disposition': 'attachment; filename="gramiette-2026-12-28.tar.gz"' }
    stubWorker().answers(new Response(bytes, { headers }))
    const phone = stubPhone('Backup')
    phone.answers(whole)
    return phone
  })
  .extend('modules', async () => {
    vi.resetModules()
    const { phoneAutoBackup } = await import('@/frontend/services/phone/PhoneAutoBackup')
    const { storageValues } = await import('@/frontend/services/storage/StorageValues')
    return { backup: phoneAutoBackup, kept: storageValues.autoBackup }
  })
  .extend('backup', ({ modules }) => modules.backup)
  .extend('kept', ({ modules }) => modules.kept)
  .extend('chooseDaily', ({ phone, backup }) => async (): Promise<void> => {
    await backup.pickFolder()
    await backup.setEvery('daily')
    phone.calls.length = 0
  })
  .extend('later', () => (hours: number): void => {
    vi.advanceTimersByTime(hours * 3_600_000)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('autoBackup', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is off until a folder and a rhythm are chosen', async ({ backup }) => {
    expect(await backup.run()).toBe(false)
    await backup.setEvery('daily')
    expect(await backup.run()).toBe(false)
    await backup.pickFolder()
    expect(await backup.run()).toBe(true)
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
    await backup.run()
    expect(phone.methods()).toEqual(['folder', 'begin', 'append', 'append', 'append', 'finish', 'prune'])
    const pieces = phone.calls.flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
    const written = Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
    expect(written.equals(Buffer.from(bytes))).toBe(true)
    expect(phone.calls.slice(-2).map(({ options }) => options)).toEqual([
      { name: 'gramiette-2026-12-28.tar.gz' },
      { keep: 7 },
    ])
    expect(phone.stored.get('app-backup-at')).toBe('2026-12-28')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes back a day or a week later, not before', async ({ backup, chooseDaily, later }) => {
    await chooseDaily()
    await backup.run()
    later(12)
    expect(await backup.run()).toBe(false)
    later(11)
    expect(await backup.run()).toBe(true)
    await backup.setEvery('weekly')
    later(6 * 24)
    expect(await backup.run()).toBe(false)
    later(24)
    expect(await backup.run()).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the failure for the screens, deletes nothing, and tries again an hour later', async ({
    whole,
    phone,
    backup,
    kept,
    chooseDaily,
    later,
  }) => {
    await chooseDaily()
    phone.answers((call) => (call.method === 'folder' ? refuse('folder_gone') : whole(call)))
    expect(await backup.run()).toBe(false)
    expect(phone.methods()).toEqual(['folder'])
    expect(kept.get()).toMatchObject({ lastAt: null, error: { code: 'folder_gone' } })
    phone.answers(whole)
    expect(await backup.run()).toBe(false)
    later(1)
    expect(await backup.run()).toBe(true)
    expect(kept.get().error).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { write: 'on a full phone', finish: () => refuse('full'), code: 'full' },
    { write: 'that came out short', finish: () => ({ bytes: 5 }), code: 'failed' },
  ])('counts a write $write as failed', async ({ finish, code }, { whole, phone, backup, kept }) => {
    await backup.pickFolder()
    phone.answers((call) => (call.method === 'finish' ? finish() : whole(call)))
    expect(await backup.run(true)).toBe(false)
    expect(phone.methods()).not.toContain('prune')
    expect(kept.get().error?.code).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on after the clock was set back', async ({ backup, kept }) => {
    kept.change({ every: 'daily', folder: 'x', lastAt: new Date(2026, 11, 28, 10).getTime() })
    expect(await backup.run()).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the folder back when it is switched off', async ({ phone, backup, kept, chooseDaily }) => {
    await chooseDaily()
    await backup.setEvery('off')
    expect(phone.methods()).toEqual(['forget'])
    expect(kept.get()).toMatchObject({ every: 'off', folder: null })
  })
})
