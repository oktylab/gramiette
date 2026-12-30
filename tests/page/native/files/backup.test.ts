import { describe, expect } from 'vitest'
import { saveBackup } from '@/page/native/files/backup'
import { fileJob } from '@/page/native/files/FileJob'
import { it as base } from '../../../plugins/it/handedOver'
import { stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

/** `phone`: takes the file; `seen`: what a screen is told while a backup is made */
const it = base
  .extend('phone', { auto: true }, ({ bytes }) => {
    const headers = { 'content-disposition': 'attachment; filename="day.tar.gz"', 'content-type': 'application/gzip' }
    stubWorker().answers(new Response(bytes, { headers }))
    return stubPhone('Files')
  })
  .extend('seen', () => {
    const seen: (string | null)[] = []
    fileJob.subscribe(() => {
      const job = fileJob.now()
      seen.push(job && `${job.kind} ${Math.round(job.done * 100)}`)
    })
    return seen
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveBackup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('hands the whole file over in pieces, then opens the share sheet', async ({ bytes, phone }) => {
    await saveBackup('2026-12-28')
    expect(phone.methods()).toEqual(['begin', 'append', 'append', 'append', 'save'])
    const pieces = phone.calls.flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
    const taken = Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
    expect(taken.equals(Buffer.from(bytes))).toBe(true)
    expect(phone.calls.at(-1)?.options).toEqual({ name: 'day.tar.gz', mime: 'application/gzip' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is seen from the first moment to the last', async ({ seen }) => {
    await saveBackup('2026-12-28')
    expect(seen).toEqual(['backup 0', 'backup 91', 'backup 97', 'backup 100', null])
  })
})
