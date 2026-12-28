import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { endpoint, pathTo } from '@/core/endpoint'

const entry = endpoint({
  method: 'GET',
  path: '/api/v1/days/[date]/entries/[id]',
  params: z.object({ date: z.string(), id: z.string() }),
  query: z.object({ words: z.string().optional(), limit: z.number().optional() }),
  answer: z.object({}),
  errors: [],
})
const params = { date: '2026-03-01', id: '7' }

describe('pathTo', () => {
  it('puts the parts in their places', () => {
    expect(pathTo(entry, { params })).toBe('/api/v1/days/2026-03-01/entries/7')
  })

  it('a part that holds a slash stays one part', () => {
    expect(pathTo(entry, { params: { ...params, id: 'a/b' } })).toBe('/api/v1/days/2026-03-01/entries/a%2Fb')
  })

  it('writes the question behind it and leaves out what is not set', () => {
    const query = { words: 'crème & co', limit: undefined }
    expect(pathTo(entry, { params, query })).toBe('/api/v1/days/2026-03-01/entries/7?words=cr%C3%A8me+%26+co')
    expect(pathTo(entry, { params, query: { limit: 20 } })).toBe('/api/v1/days/2026-03-01/entries/7?limit=20')
  })
})
