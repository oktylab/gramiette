import { describe, expect, it as base } from 'vitest'
import { ApiError } from '@/page/api/ApiError'
import { errorText } from '@/page/format/errorText'

/** `key`: a translator that answers the name of the text; `textOf(status, code, locale)`: what a refusal of the engine says */
const it = base
  .extend(
    'key',
    () =>
      (name: string): string =>
        name,
  )
  .extend(
    'textOf',
    ({ key }) =>
      (status: number, code: string, locale?: string): string =>
        errorText(new ApiError(status, code, 'the words of the engine'), key, locale),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('errorText', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has words of its own for each kind of failure', ({ textOf }) => {
    expect(textOf(0, 'unreachable')).toBe('common.offline')
    expect(textOf(429, 'too_many')).toBe('error.rateLimited')
    expect(textOf(503, 'provider_rate_limited')).toBe('error.rateLimited')
    expect(textOf(502, 'provider_error')).toBe('error.provider')
    expect(textOf(500, 'internal')).toBe('common.error')
    expect(textOf(404, 'not_found')).toBe('error.notFound')
    expect(textOf(400, 'invalid_input')).toBe('error.invalid')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('passes a reason for people on in English only', ({ textOf }) => {
    expect(textOf(409, 'already_taken', 'en')).toBe('the words of the engine')
    expect(textOf(409, 'already_taken', 'fr')).toBe('common.error')
    expect(textOf(409, 'already_taken')).toBe('common.error')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the words of a screen, and never those of a fault in the program', ({ key }) => {
    expect(errorText(new Error('Il manque le poids'), key)).toBe('Il manque le poids')
    expect(errorText(new TypeError('x is undefined'), key)).toBe('common.error')
    expect(errorText('broken', key)).toBe('common.error')
  })
})
