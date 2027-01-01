import { describe, expect, it as base } from 'vitest'
import { LOG } from '@/shared/config/system/log'
import { LogContent } from '@/shared/core/LogContent'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'told',
  () =>
    (value: unknown): unknown =>
      new LogContent(LOG).of(value),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what the log says about a value', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the value itself when it is small, and its size when it is not', ({ told }) => {
    const at = new Date('2026-12-07T08:30:00Z')
    expect(told({ name: 'Oats', amount: 60, at, ids: [1, 2] })).toEqual({
      name: 'Oats',
      amount: 60,
      at: '2026-12-07T08:30:00.000Z',
      ids: [1, 2],
    })
    const photo = `data:image/jpeg;base64,${'/9j/4AAQ'.repeat(5000)}`
    expect(
      told({
        photo,
        bytes: new Uint8Array(1_200_000),
        file: new Blob(['abc'], { type: 'application/gzip' }),
        days: Array.from({ length: 90 }, (_, i) => i),
        run: () => 1,
      }),
    ).toEqual({
      photo: '(40023 letters)',
      bytes: '(1200000 bytes)',
      file: '(3 bytes of application/gzip)',
      days: [0, 1, 2, 3, '… 86 more'],
      run: undefined,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is short however large and deep the thing is', ({ told }) => {
    const deep = (left: number): unknown =>
      left ? Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`part${i}`, deep(left - 1)])) : 'end'
    expect(JSON.stringify(told(deep(4))).length).toBeLessThan(4000)
    const wide = Object.fromEntries(Array.from({ length: 9000 }, (_, i) => [`part${i}`, i]))
    expect(JSON.stringify(told(wide)).length).toBeLessThan(4000)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never holds a password or a key, wherever it stands', ({ told }) => {
    const key = 'sk-Ab3dEf6hIj9kLm2nOp5qRs8tUv1wXy4z'
    const sent = {
      password: 'hunter2',
      settings: { apiKey: 'abc', 'x-auth-token': 'def' },
      url: 'https://tiles.example.org/1/2?key=abcdef&size=2',
      text: `{"clientSecret": "xyz", "n": 1}`,
      header: 'Authorization: Bearer abc.def.ghi',
      bare: `it said ${key} is wrong`,
      failed: new Error(`refused: access_token=zzz`),
    }
    const text = JSON.stringify(told(sent))
    for (const secret of ['hunter2', 'abc', 'def', 'xyz', 'zzz', key]) expect.soft(text, secret).not.toContain(secret)
    expect(text).toContain('size=2')
  })
})
