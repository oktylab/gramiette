// The phone's only copy of the diary, after the app was killed at the worst moments.
import { describe, expect } from 'vitest'
import { DatabaseDamaged } from '@/entrypoints/worker/databaseErrors'
import { it } from '../../plugins/it/safeOpfs'
import type { FakeOpfs } from '../../plugins/stubs/opfs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a killed app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every meal, whichever step of writing the list it died at', async ({ live, mealsOn }) => {
    const { phone, files } = live
    const killed: { at: string; left: FakeOpfs }[] = []
    phone.onChange = (file, what) => {
      if (file.startsWith('state')) killed.push({ at: `before ${what} of ${file}`, left: phone.copy() })
    }
    await files.save()
    phone.onChange = null
    expect(killed.map(({ at }) => at)).toEqual([
      'before truncate of state.copy',
      'before write of state.copy',
      'before flush of state.copy',
      'before truncate of state.txt',
      'before write of state.txt',
      'before flush of state.txt',
    ])
    for (const { at, left } of killed) expect(await mealsOn(left), at).toBe(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every meal when the last line of the list is cut off', async ({ left, mealsOn }) => {
    const list = left.text('db', 'state.txt')
    left.write('db', 'state.txt', `${list}\n{"opp":"createPoolFile","ar`)
    expect(await mealsOn(left)).toBe(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops, and changes nothing, when both lists are unreadable', async ({ left, open }) => {
    left.write('db', 'state.txt', '{"root":{"ty')
    left.write('db', 'state.copy', '{"ro')
    const before = left.folder('db/data').files.size
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
    expect(left.text('db', 'state.txt')).toBe('{"root":{"ty')
    expect(left.folder('db/data').files.size).toBe(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a database made before there was a second list', async ({ left, mealsOn }) => {
    left.folder('db').files.delete('state.copy')
    expect(await mealsOn(left)).toBe(500)
  })
})
