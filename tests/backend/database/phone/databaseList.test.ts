import { describe, expect, it } from 'vitest'
import { DatabaseDamaged } from '@/backend/database/phone/databaseErrors'
import { repairList } from '@/backend/database/phone/databaseList'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('repairList, which list to go on with', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('its own when it is whole, else the copy, and an empty folder is a new one', () => {
    expect(repairList('{"a":1}\n{"b":2}', '')).toBeNull()
    expect(repairList('{"a":1}', '{"old":1}')).toBeNull()
    expect(repairList('{"a":1}\n{"b":2}\n{"c', '')).toBe('{"a":1}\n{"b":2}')
    expect(repairList('', '{"copy":1}')).toBe('{"copy":1}')
    expect(repairList('', '')).toBeNull()
    expect(() => repairList('', '{"torn')).toThrow(DatabaseDamaged)
    expect(() => repairList('{"torn', '')).toThrow(DatabaseDamaged)
  })
})
