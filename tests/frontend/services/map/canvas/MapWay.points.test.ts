import { describe, expect } from 'vitest'
import { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { ActivityEngine } from '@/frontend/utils/activity/ActivityEngine'
import { fixesOfLines } from '../../../../plugins/builders/recording'
import { networkLines, recorderLines } from '../../../../plugins/builders/recorderLines'
import { it } from './MapWay.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the places the phone was told', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are all drawn, good ones, rough ones and those of the networks, however late they come', async ({
    screen,
    open,
  }) => {
    const walker = { t: 0, north: 0, east: 0, isAgain: true }
    const good = recorderLines(walker, 30, { speed: 8 })
    const rough = recorderLines({ ...walker, t: 30, north: 240, isAgain: false }, 20, { speed: 8, acc: 60 })
    const networks = networkLines([8.5, 16.5, 24.5, 32.5, 40.5, 48.5], { speed: 8, off: 15 })
    const lines = [...good, ...rough, ...networks]
    const fixes = fixesOfLines(lines)
    const { path } = new ActivityEngine().at(fixes, { now: 51, goesSince: 0, clock: 51 })
    expect(path.raw).toHaveLength(lines.length - 1)
    const { canvas } = await open(MapWay, { raw: path.raw, parts: [] })
    canvas.jumpTo({ center: [2.35, 48.8518], zoom: 16, pitch: 0 })
    await screen.frames(12)
    expect(screen.pen.rounds.slice(-2)).toEqual([50, 6])
  })
})
