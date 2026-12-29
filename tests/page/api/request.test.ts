import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/page/api/ApiError'
import { request, writes } from '@/page/api/request'
import { stubWorker } from '../../support/stubWorker'

describe('request', () => {
  const worker = stubWorker()
  const stops: (() => void)[] = []
  afterEach(() => stops.splice(0).forEach((stop) => stop()))
  afterAll(() => vi.unstubAllGlobals())

  const answers = (status: number, body: string): void => worker.answers(new Response(body, { status }))

  async function refusal(): Promise<Pick<ApiError, 'status' | 'code' | 'message' | 'details'>> {
    const error: unknown = await request('/api/v1/x').catch((e: unknown) => e)
    if (!(error instanceof ApiError)) throw new Error('not refused')
    return { status: error.status, code: error.code, message: error.message, details: error.details }
  }

  it('gives the JSON of the answer, and null when there is none', async () => {
    answers(200, '{"ok":true}')
    expect(await request('/api/v1/x')).toEqual({ ok: true })
    answers(200, '')
    expect(await request('/api/v1/x')).toBeNull()
  })

  it('sends a body as JSON, and none for a question', async () => {
    answers(200, '{}')
    await request('/api/v1/x?a=1', { method: 'POST', body: { b: 2 } })
    expect(worker.asked.at(-1)).toEqual({
      path: '/api/v1/x?a=1',
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { b: 2 },
    })
    await request('/api/v1/x')
    expect(worker.asked.at(-1)).toEqual({ path: '/api/v1/x', method: 'GET', headers: {}, body: null })
  })

  it('reads why it was refused', async () => {
    answers(409, '{"error":{"code":"taken","message":"There is one","details":{"id":"7"}}}')
    expect(await refusal()).toEqual({ status: 409, code: 'taken', message: 'There is one', details: { id: '7' } })
    const short = { code: 'nothing_done', message: 'Too short to keep' }
    answers(409, JSON.stringify({ error: short }))
    expect(await refusal()).toMatchObject({ status: 409, ...short })
    answers(404, '{"status":"unknown","code":"123"}')
    expect(await refusal()).toEqual({
      status: 404,
      code: 'unknown',
      message: '',
      details: { status: 'unknown', code: '123' },
    })
    answers(500, 'no JSON')
    expect(await refusal()).toEqual({ status: 500, code: 'http_500', message: '', details: null })
  })

  it('says when the engine broke off, but passes on that the screen gave up', async () => {
    worker.answers(new Error('out of memory'))
    expect(await refusal()).toMatchObject({ status: 0, code: 'unreachable' })
    await expect(request('/api/v1/x', { signal: AbortSignal.abort() })).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('tells who follows the diary about each change that was saved', async () => {
    const changed = vi.fn()
    stops.push(writes.subscribe(changed))
    answers(200, '{}')
    await request('/api/v1/x')
    expect(changed).not.toHaveBeenCalled()
    await request('/api/v1/x', { method: 'DELETE' })
    expect(changed).toHaveBeenCalledTimes(1)
    answers(400, '{}')
    await request('/api/v1/x', { method: 'DELETE' }).catch(() => null)
    expect(changed).toHaveBeenCalledTimes(1)
  })
})
