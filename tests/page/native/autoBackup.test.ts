import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type * as AutoBackup from '@/page/native/autoBackup'
import { type PhoneCall, refuse, stubPhone, type StubbedPhone } from '../../stubs/phone'
import { stubWorker } from '../../support/stubWorker'

const HOUR = 3_600_000
const FILE = 'portion-2026-12-28.tar.gz'
// more than two of the pieces it is written in
const bytes = new Uint8Array(2_000_000).map((_, index) => index % 251)

let phone: StubbedPhone
let backup: typeof AutoBackup

const later = (hours: number): void => void vi.setSystemTime(Date.now() + hours * HOUR)

function whole({ method }: PhoneCall): unknown {
  if (method === 'pick' || method === 'folder') return { name: 'Backups' }
  return method === 'finish' ? { bytes: bytes.length } : {}
}

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] })
  stubWorker().answers(new Response(bytes, { headers: { 'content-disposition': `attachment; filename="${FILE}"` } }))
  phone = stubPhone('Backup')
  phone.answers(whole)
  backup = await import('@/page/native/autoBackup')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function chooseDaily(): Promise<void> {
  await backup.pickBackupFolder()
  await backup.setBackupEvery('daily')
  phone.calls.length = 0
}

it('is off until a folder and a rhythm are chosen', async () => {
  expect(await backup.runAutoBackup()).toBe(false)
  await backup.setBackupEvery('daily')
  expect(await backup.runAutoBackup()).toBe(false)
  await backup.pickBackupFolder()
  expect(await backup.runAutoBackup()).toBe(true)
})

it('writes the whole file in pieces, and deletes old ones only after that', async () => {
  await chooseDaily()
  await backup.runAutoBackup()
  expect(phone.methods()).toEqual(['folder', 'begin', 'append', 'append', 'append', 'finish', 'prune'])
  const pieces = phone.calls.flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
  const written = Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
  expect(written.equals(Buffer.from(bytes))).toBe(true)
  expect(phone.calls.slice(-2).map(({ options }) => options)).toEqual([{ name: FILE }, { keep: 7 }])
  expect(phone.stored.get('app-backup-at')).toBe('2026-12-28')
})

it('comes back a day or a week later, not before', async () => {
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

it('keeps the failure for the screens, deletes nothing, and tries again an hour later', async () => {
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

it.each([
  { write: 'on a full phone', finish: () => refuse('full'), code: 'full' },
  { write: 'that came out short', finish: () => ({ bytes: 5 }), code: 'failed' },
])('counts a write $write as failed', async ({ finish, code }) => {
  await backup.pickBackupFolder()
  phone.answers((call) => (call.method === 'finish' ? finish() : whole(call)))
  expect(await backup.runAutoBackup(true)).toBe(false)
  expect(phone.methods()).not.toContain('prune')
  expect(backup.autoBackup().error?.code).toBe(code)
})

it('goes on after the clock was set back', () => {
  const ahead = Date.now() + HOUR
  expect(backup.backupDue({ ...backup.autoBackup(), every: 'daily', folder: 'x', lastAt: ahead })).toBe(true)
})

it('gives the folder back when it is switched off', async () => {
  await chooseDaily()
  await backup.setBackupEvery('off')
  expect(phone.methods()).toEqual(['forget'])
  expect(backup.autoBackup()).toMatchObject({ every: 'off', folder: null })
})
