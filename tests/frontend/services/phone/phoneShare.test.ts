import { describe, expect, it } from 'vitest'
import { fileFromApi, keepFile } from '@/frontend/services/phone/phoneShare'
import { stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('keepFile', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('hands the whole file of the engine over in pieces, with its name', async () => {
    const bytes = new Uint8Array(2_000_000).map((_, index) => index % 251)
    const headers = { 'content-disposition': 'attachment; filename="day.json.gz"', 'content-type': 'application/gzip' }
    stubWorker().answers(new Response(bytes, { headers }))
    const phone = stubPhone('Files')
    const file = await fileFromApi('/api/v1/data-files/export', 'otherwise.json')
    await keepFile(file)
    expect(phone.methods()).toEqual(['begin', 'append', 'append', 'append', 'finish'])
    const pieces = phone.calls.flatMap(({ options }) => ('data' in options ? [String(options.data)] : []))
    const taken = Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
    expect(taken.equals(Buffer.from(bytes))).toBe(true)
    expect(phone.calls.at(-1)?.options).toEqual({ name: 'day.json.gz' })
    expect(file.content.type).toBe('application/gzip')
  })
})
