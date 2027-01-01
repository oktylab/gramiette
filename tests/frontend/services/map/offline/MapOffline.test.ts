import { describe, expect, vi } from 'vitest'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapPackStore } from '@/frontend/services/map/tiles/MapPackStore'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { filesOf, mapAt } from '../../../../plugins/builders/mapPlaces'
import { it as base } from '../../../../plugins/it/phoneMaps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('nairobi', () => mapAt(-1.29, 36.82))
  .extend('listed', ({ quito }) => () => {
    const { maps } = mapOffline.now()
    return maps.map(({ id, isWhole }) => [id === quito.id ? 'Quito' : 'Nairobi', isWhole ? 'whole' : 'begun'])
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the maps on the phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('come one after the other, however quickly they are tapped', async ({
    phone,
    server,
    download,
    quito,
    nairobi,
    settled,
    listed,
  }) => {
    let answerName = (): void => undefined
    server.names = new Promise((resolve) => (answerName = resolve))
    download(quito)
    expect.soft(mapOffline.now().going?.id, 'it goes on from the tap, not from its name').toBe(quito.id)
    await vi.waitFor(() => expect(server.open).toBe(1))
    download(quito)
    download(nairobi)
    expect.soft(mapOffline.now().waiting).toEqual([nairobi.id])
    answerName()
    await settled()

    expect(server.most, 'as many requests at once as the server allows').toBe(4)
    expect(listed()).toEqual([
      ['Quito', 'whole'],
      ['Nairobi', 'whole'],
    ])
    const twice = server.tiles.filter((url, i) => server.tiles.indexOf(url) !== i)
    expect(twice.length, 'but for the tile that says the name').toBeLessThanOrEqual(2)
    expect(phone.files.size).toBe(filesOf(quito).length + filesOf(nairobi).length)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stop where they are told to, and go on from there', async ({
    phone: _phone,
    server,
    download,
    quito,
    nairobi,
    settled,
    listed,
  }) => {
    download(quito)
    mapOffline.stop(quito.id)
    expect.soft(mapOffline.now(), 'nothing of it had come').toMatchObject({ maps: [], going: null, waiting: [] })
    download(quito)
    const askedAtMiddle = await new Promise<number>((resolve) => {
      const leave = mapOffline.subscribe(() => {
        if (!mapOffline.has(quito)) return
        leave()
        resolve(server.tiles.length)
      })
    })
    expect(askedAtMiddle, 'of 218 pieces, until the middle has all three kinds').toBeLessThan(70)
    mapOffline.stop(quito.id)
    expect(mapOffline.has(quito), 'what came whole stays').toBe(true)
    expect(listed()).toEqual([['Quito', 'begun']])
    expect.soft(mapOffline.now().going).toBeNull()
    const before = server.tiles.length
    download(nairobi)
    download(quito)
    await settled()
    expect(listed()).toEqual([
      ['Quito', 'whole'],
      ['Nairobi', 'whole'],
    ])
    expect(server.tiles.length - before, 'what had come is not asked again').toBeLessThan(2 * 218)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lose no file when their list is damaged', async ({ phone, start, quito, nairobi, listed }) => {
    phone.keep(quito, nairobi)
    const { size } = phone.files
    vi.useFakeTimers()
    phone.write((text) => text.replace(`"lat":${quito.lat}`, '"lat":null'))
    start()
    await vi.advanceTimersByTimeAsync(60_000)
    expect.soft(listed(), 'only the damaged one is dropped').toEqual([['Nairobi', 'whole']])
    expect(phone.files.size).toBe(size)

    phone.write((text) => text.slice(0, 50))
    start()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(listed()).toEqual([])
    expect(phone.files.size, 'nor when nothing of the list can be read').toBe(size)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be taken back with their files as long as the notice stands', async ({ phone, start, quito }) => {
    phone.keep(quito)
    const files = [...phone.files.keys()]
    const street = { z: 13, x: quito.x * 2, y: quito.y * 2 }
    const [pack = ''] = files.filter((key) => key === `streets-12-${quito.x}-${quito.y}`)
    vi.useFakeTimers()
    const undo = mapOffline.remove(quito.id)
    noticeToasts.show('Deleted', { action: { label: 'Undo', run: undo } })
    noticeToasts.hold()
    expect.soft(await mapPackStore.read(pack, street), 'the map is empty there at once').toBeNull()
    await vi.advanceTimersByTimeAsync(20_000)
    start()
    await vi.advanceTimersByTimeAsync(20_000)
    noticeToasts.remove()
    undo()
    expect(mapOffline.has(quito)).toBe(true)
    expect([...phone.files.keys()]).toEqual(files)
    expect(await mapPackStore.read(pack, street)).toHaveLength(0)

    mapOffline.remove(quito.id)
    await vi.advanceTimersByTimeAsync(9000)
    expect(phone.files.size, 'and go when it is gone').toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be taken back also when nothing of them had arrived', async ({ phone, server, download, quito }) => {
    let answerName = (): void => undefined
    server.names = new Promise((resolve) => (answerName = resolve))
    download(quito)
    await vi.waitFor(() => expect(server.open).toBe(1))
    expect(phone.files.size).toBe(0)
    const undo = mapOffline.remove(quito.id)
    expect(mapOffline.now()).toMatchObject({ maps: [], waiting: [] })
    undo()
    expect(mapOffline.now()).toMatchObject({ maps: [{ id: quito.id, isStopped: true }], waiting: [] })
    answerName()
    await vi.waitFor(() => expect(server.open).toBe(0))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave the files another map needs, also when the app was closed meanwhile', async ({ phone, start, quito }) => {
    const beside = mapAt(-0.18, -78.3)
    phone.keep(quito, beside)
    vi.useFakeTimers()
    mapOffline.remove(quito.id)
    vi.clearAllTimers()
    phone.reopen()
    start()
    await vi.advanceTimersByTimeAsync(0)
    expect([...phone.files.keys()].toSorted()).toEqual(filesOf(beside).toSorted())
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep what is to be deleted for the next start when the folder cannot be opened', async ({
    phone,
    start,
    quito,
  }) => {
    phone.keep(quito)
    const { storage } = navigator
    vi.useFakeTimers()
    mapOffline.remove(quito.id)
    Object.assign(navigator, { storage: undefined })
    await vi.advanceTimersByTimeAsync(20_000)
    expect(phone.files.size).toBe(filesOf(quito).length)
    Object.assign(navigator, { storage })
    start()
    await vi.advanceTimersByTimeAsync(0)
    expect(phone.files.size).toBe(0)
  })
})
