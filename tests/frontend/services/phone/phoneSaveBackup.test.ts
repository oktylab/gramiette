import { describe, expect } from 'vitest'
import { phoneFileJob } from '@/frontend/services/phone/PhoneFileJob'
import { saveBackup } from '@/frontend/services/phone/phoneSaveBackup'
import { it as base } from '../../../plugins/it/handedOver'
import { stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('phone', { auto: true }, ({ bytes }) => {
    const headers = { 'content-disposition': 'attachment; filename="day.tar.gz"', 'content-type': 'application/gzip' }
    stubWorker().answers(new Response(bytes, { headers }))
    return stubPhone('Files')
  })
  .extend('seen', () => {
    const seen: (string | null)[] = []
    phoneFileJob.subscribe(() => {
      const job = phoneFileJob.now()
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
