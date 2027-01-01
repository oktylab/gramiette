import { describe, expect } from 'vitest'
import { DatabaseDamaged } from '@/backend/database/phone/databaseErrors'
import type { FakeOpfs } from '../../../plugins/stubs/opfs'
import { it } from './SafeOpfsFS.it'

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
  it('has every meal when its list is cut off or empty, and when it is from before there was a second one', async ({
    left,
    mealsOn,
  }) => {
    const list = left.text('db', 'state.txt')
    const lists = { 'cut off': `${list}\n{"opp":"createPoolFile","ar`, empty: '' }
    for (const [what, text] of Object.entries(lists)) {
      const phone = left.copy()
      phone.write('db', 'state.txt', text)
      expect(await mealsOn(phone), what).toBe(500)
    }
    left.folder('db').files.delete('state.copy')
    expect(await mealsOn(left)).toBe(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops, and changes nothing, when neither list can be read', async ({ left, open }) => {
    const { size } = left.folder('db/data').files
    const lists = [
      ['{"root":{"ty', '{"ro'],
      ['', '{"ro'],
      ['{"root":{"ty', ''],
    ] as const
    for (const [list, copy] of lists) {
      const phone = left.copy()
      phone.write('db', 'state.txt', list)
      phone.write('db', 'state.copy', copy)
      const what = `${list} and ${copy}`
      await expect(open(phone), what).rejects.toThrow(DatabaseDamaged)
      expect(phone.text('db', 'state.txt'), what).toBe(list)
      expect(phone.folder('db/data').files.size, what).toBe(size)
    }
  })
})
