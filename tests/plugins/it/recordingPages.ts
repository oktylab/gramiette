import { onTestFinished, vi } from 'vitest'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { recorder } from '@/frontend/services/recorder/Recorder'
import { activities } from '@/shared/schemas/activity/activities'
import { placeTile, streetTile } from '../builders/mapTiles'
import { HEARD_FROM, type HeardStep, recorderLines } from '../builders/recorderLines'
import { allDrawnAndQuiet } from '../screen/screenProbe'
import { stubMapFolder } from '../stubs/mapFolder'
import { network } from '../stubs/network'
import { stubRecorderPhone } from '../stubs/recorderPhone'
import { it as base } from './activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('phone', ({ page: _page }) => stubRecorderPhone())
  .extend(
    'hasMap',
    ({ phone, hasMapIn }) =>
      (): void =>
        hasMapIn(phone.phone.stored),
  )
  .extend('walker', ({ app, phone, withMap }) => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: phone.now })
    const at = { north: 0, east: 0, isAgain: true }
    const waits = async (seconds: number): Promise<void> => {
      phone.now += seconds * 1000
      vi.setSystemTime(phone.now - 1000)
      vi.advanceTimersByTime(1000)
      await vi.waitFor(() => {
        if (recorder.now().lines < phone.lines.length) throw new Error('the places were not read yet')
      })
      await allDrawnAndQuiet()
    }
    return {
      at,
      waits,
      isThere: async (acc = 5): Promise<void> => {
        phone.notice({ isOff: false, provider: 'gps', ...HEARD_FROM, acc })
        await withMap()
      },
      goes: async (seconds: number, step: HeardStep = {}): Promise<void> => {
        const { item } = await app.ask(activities.going, {})
        const t = Math.round((phone.now - Date.parse(item?.startedAt ?? '')) / 1000)
        phone.lines.push(...recorderLines({ t, ...at }, seconds, step, item?.startedAt))
        const { speed = 1.4, east = 0 } = step
        Object.assign(at, { north: at.north + speed * seconds, east: at.east + east * seconds, isAgain: false })
        await waits(seconds)
      },
    }
  })
  .extend('folder', ({ page: _page }) => {
    const own = navigator
    const folder = stubMapFolder()
    const { storage } = navigator
    vi.stubGlobal('navigator', own)
    Object.defineProperty(own, 'storage', { value: storage, configurable: true })
    onTestFinished(() => mapOffline.forget())
    return folder
  })
  .extend('server', ({ folder: _folder }) => {
    const gate = Promise.withResolvers<void>()
    const street = Array.from({ length: 18 }, (_, i): [number, number] => [3896, 256 * i - 64])
    const server = { ...gate, left: 100, isDown: false, came: new Set<string>() }
    onTestFinished(() => gate.resolve())
    network({
      '/planet': { body: { tiles: ['https://tiles/ways/{z}/{x}/{y}'] } },
      '/ways/10/': ({ url }) => {
        server.came.add(url)
        return new Response(placeTile('Paris'))
      },
      '': async ({ url }, init) => {
        if (init?.method === 'HEAD')
          return new Response(null, { headers: { 'content-length': url.includes('/12/') ? '100000' : '10000' } })
        if (server.left-- <= 0) await server.promise
        server.came.add(url)
        if (url.includes('/ways/14/8298/563')) return new Response(streetTile(...street))
        return new Response(null, { status: 204 })
      },
    })
    return server
  })
