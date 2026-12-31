import { beforeEach, describe, expect, it } from 'vitest'
import { areaAround } from '@/frontend/utils/map/mapArea'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { stubLocalStorage } from '../../../../plugins/stubs/localStorage'
import { network } from '../../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the maps on the phone', () => {
  beforeEach(() => void stubLocalStorage())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forget a download that was stopped before anything of it came', async () => {
    const asked = network({ '': { body: {} } })
    const area = areaAround({ lat: 38.7139, lon: -9.1395 })
    mapOffline.download(area, { going: '', done: '', full: '' })
    expect(mapOffline.now().maps).toHaveLength(1)
    mapOffline.stop(area.id)
    expect(mapOffline.now().maps).toEqual([])
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(asked).toHaveLength(1)
  })
})
